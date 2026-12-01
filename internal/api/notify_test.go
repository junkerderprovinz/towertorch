package api

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"reflect"
	"strings"
	"testing"

	"github.com/junkerderprovinz/parleyport/kit/notify"
)

type fakeChannels struct {
	stored  []notify.Channel
	saves   int
	tested  []notify.Channel
	result  notify.Result
	loadErr error
}

func (f *fakeChannels) LoadChannels() ([]notify.Channel, error) { return f.stored, f.loadErr }

func (f *fakeChannels) SaveChannels(c []notify.Channel) error {
	f.saves++
	f.stored = c
	return nil
}

func (f *fakeChannels) Test(_ context.Context, ch notify.Channel) notify.Result {
	f.tested = append(f.tested, ch)
	return f.result
}

// secretChannels are one channel of every kind that keeps a secret, each
// secret a word that turns up nowhere else.
func secretChannels() []notify.Channel {
	return []notify.Channel{
		{ID: "hook", Kind: notify.KindWebhook, Enabled: true, On: notify.OnAlways, Webhook: &notify.Webhook{
			URL: "https://hooks.example.org/in/HOOKPATHSECRET", Method: "POST",
			Headers: map[string]string{"Authorization": "Bearer HEADERSECRET"},
			Body:    `{"title":"%%title%%","token":"BODYSECRET"}`,
		}},
		{ID: "discord", Kind: notify.KindDiscord, Enabled: true, Discord: &notify.Discord{URL: "https://discord.com/api/webhooks/123/DISCORDSECRET"}},
		{ID: "gotify", Kind: notify.KindGotify, Enabled: true, Gotify: &notify.Gotify{URL: "https://gotify.example.org", Token: "GOTIFYSECRET"}},
		{ID: "ntfy", Kind: notify.KindNtfy, Enabled: true, Ntfy: &notify.Ntfy{URL: "https://ntfy.sh/TOPICSECRET", Token: "NTFYSECRET"}},
		{ID: "matrix", Kind: notify.KindMatrix, Enabled: true, Matrix: &notify.Matrix{Homeserver: "https://matrix.example.org", Room: "!room:example.org", Token: "MATRIXSECRET"}},
		{ID: "mail", Kind: notify.KindSMTP, Enabled: true, SMTP: &notify.SMTP{Host: "mail.example.org", Username: "tower", Password: "SMTPSECRET", From: "tower@example.org", To: "me@example.org"}},
	}
}

var secrets = []string{"HOOKPATHSECRET", "HEADERSECRET", "BODYSECRET", "DISCORDSECRET", "GOTIFYSECRET", "TOPICSECRET", "NTFYSECRET", "MATRIXSECRET", "SMTPSECRET"}

func notifyServer(f *fakeChannels) *Server { return &Server{Store: &memStore{}, Channels: f} }

func loadNotify(t *testing.T, s *Server) (notifyConfig, string) {
	t.Helper()
	rec := call(s, http.MethodGet, "/api/notify", "")
	if rec.Code != http.StatusOK {
		t.Fatalf("load = %d %s", rec.Code, rec.Body)
	}
	var cfg notifyConfig
	if err := json.Unmarshal(rec.Body.Bytes(), &cfg); err != nil {
		t.Fatal(err)
	}
	return cfg, rec.Body.String()
}

func answer(t *testing.T, body []byte) notifyAnswer {
	t.Helper()
	var a notifyAnswer
	if err := json.Unmarshal(body, &a); err != nil {
		t.Fatalf("answer %s: %v", body, err)
	}
	return a
}

func TestTheCardLoadsTheChannelsWithEverySecretMasked(t *testing.T) {
	cfg, raw := loadNotify(t, notifyServer(&fakeChannels{stored: secretChannels()}))
	for _, s := range secrets {
		if strings.Contains(raw, s) {
			t.Errorf("%s came back to the browser: %s", s, raw)
		}
	}
	if len(cfg.Channels) != len(secretChannels()) {
		t.Fatalf("%d channels came back", len(cfg.Channels))
	}
	for _, c := range cfg.Channels {
		if !strings.Contains(mustJSON(t, c), notify.RedactedValue) {
			t.Errorf("channel %s shows no mask: %s", c.ID, mustJSON(t, c))
		}
	}
}

func TestTheCardLoadsNoChannelsAsAnEmptyList(t *testing.T) {
	for name, stored := range map[string][]notify.Channel{"nil": nil, "empty": {}} {
		_, raw := loadNotify(t, notifyServer(&fakeChannels{stored: stored}))
		if strings.TrimSpace(raw) != `{"channels":[]}` {
			t.Errorf("%s: %s", name, raw)
		}
	}
}

func TestALoadTheStoreCannotAnswerFails(t *testing.T) {
	rec := call(notifyServer(&fakeChannels{loadErr: errors.New("flash unreadable")}), http.MethodGet, "/api/notify", "")
	if rec.Code != http.StatusInternalServerError {
		t.Errorf("load = %d", rec.Code)
	}
}

func TestAMaskedSecretSurvivesASave(t *testing.T) {
	f := &fakeChannels{stored: secretChannels()}
	s := notifyServer(f)
	cfg, _ := loadNotify(t, s)
	for i := range cfg.Channels {
		cfg.Channels[i].Name = "renamed"
		cfg.Channels[i].Enabled = false
	}
	rec := call(s, http.MethodPut, "/api/notify", mustJSON(t, cfg))
	if a := answer(t, rec.Body.Bytes()); rec.Code != http.StatusOK || !a.OK {
		t.Fatalf("save = %d %s", rec.Code, rec.Body)
	}
	want := secretChannels()
	for i := range want {
		want[i].Name = "renamed"
		want[i].Enabled = false
	}
	if !reflect.DeepEqual(f.stored, want) {
		t.Errorf("stored\n%s\nwant\n%s", mustJSON(t, f.stored), mustJSON(t, want))
	}
}

func TestASecretDoesNotFollowItsChannelToAnotherServer(t *testing.T) {
	f := &fakeChannels{stored: secretChannels()}
	s := notifyServer(f)
	cfg, _ := loadNotify(t, s)
	cfg.Channels[2].Gotify.URL = "https://elsewhere.example.org"
	rec := call(s, http.MethodPut, "/api/notify", mustJSON(t, cfg))
	if a := answer(t, rec.Body.Bytes()); !a.OK {
		t.Fatalf("save = %d %s", rec.Code, rec.Body)
	}
	if g := f.stored[2].Gotify; g.URL != "https://elsewhere.example.org" || g.Token != "" {
		t.Errorf("gotify stored as %+v", g)
	}
	if f.stored[3].Ntfy.Token != "NTFYSECRET" {
		t.Errorf("the channel beside it lost its token: %+v", f.stored[3].Ntfy)
	}
}

func TestChannelsTheKitCannotUseComeBackWithItsProblems(t *testing.T) {
	for _, c := range []struct {
		name     string
		channels string
		want     notify.Problem
	}{
		{"an address missing", `[{"id":"ntfy","kind":"ntfy","enabled":true,"ntfy":{"url":""}}]`,
			notify.Problem{Index: 0, Channel: "ntfy", Field: "ntfy.url", Code: notify.ProblemMissingField}},
		{"an address that is none", `[{"id":"unraid","kind":"unraid","enabled":true},{"id":"discord","kind":"discord","enabled":true,"discord":{"url":"discord"}}]`,
			notify.Problem{Index: 1, Channel: "discord", Field: "discord.url", Code: notify.ProblemBadURL}},
		{"one id twice", `[{"id":"unraid","kind":"unraid","enabled":true},{"id":"unraid","kind":"unraid","enabled":true}]`,
			notify.Problem{Index: 1, Channel: "unraid", Code: notify.ProblemDuplicateID}},
		{"a kind nobody knows", `[{"id":"pigeon","kind":"pigeon","enabled":true}]`,
			notify.Problem{Index: 0, Channel: "pigeon", Field: "kind", Code: notify.ProblemUnknownKind}},
	} {
		t.Run(c.name, func(t *testing.T) {
			f := &fakeChannels{stored: secretChannels()}
			rec := call(notifyServer(f), http.MethodPut, "/api/notify", `{"channels":`+c.channels+`}`)
			a := answer(t, rec.Body.Bytes())
			if rec.Code != http.StatusOK || a.OK || len(a.Problems) == 0 {
				t.Fatalf("save = %d %s", rec.Code, rec.Body)
			}
			if a.Problems[0] != c.want {
				t.Errorf("problem %+v, want %+v", a.Problems[0], c.want)
			}
			if f.saves != 0 || !reflect.DeepEqual(f.stored, secretChannels()) {
				t.Error("a refused list was saved")
			}
		})
	}
}

func TestASaveThatIsNoJSONIsABadRequest(t *testing.T) {
	f := &fakeChannels{}
	rec := call(notifyServer(f), http.MethodPut, "/api/notify", `channels`)
	if rec.Code != http.StatusBadRequest || f.saves != 0 {
		t.Errorf("save = %d, saves %d", rec.Code, f.saves)
	}
}

func TestATestTakesTheStoredSecretAndAnswersTheKitsCode(t *testing.T) {
	stored := secretChannels()
	for _, c := range []struct {
		name   string
		result notify.Result
		want   notifyAnswer
	}{
		{"it went through", notify.Result{Channel: "gotify"}, notifyAnswer{OK: true}},
		{"no answer in time", notify.Result{Channel: "gotify", Code: notify.CodeTimeout, Err: errors.New("timeout")}, notifyAnswer{Code: notify.CodeTimeout}},
		{"the server said no", notify.Result{Channel: "gotify", Code: notify.CodeAuth, Err: errors.New("401")}, notifyAnswer{Code: notify.CodeAuth}},
	} {
		t.Run(c.name, func(t *testing.T) {
			f := &fakeChannels{stored: stored, result: c.result}
			s := notifyServer(f)
			cfg, _ := loadNotify(t, s)
			rec := call(s, http.MethodPost, "/api/notify/test", mustJSON(t, cfg.Channels[2]))
			if rec.Code != http.StatusOK {
				t.Fatalf("test = %d %s", rec.Code, rec.Body)
			}
			if a := answer(t, rec.Body.Bytes()); !reflect.DeepEqual(a, c.want) {
				t.Errorf("answer %+v, want %+v", a, c.want)
			}
			if len(f.tested) != 1 || f.tested[0].Gotify.Token != "GOTIFYSECRET" {
				t.Errorf("tested %+v", f.tested)
			}
			if f.saves != 0 {
				t.Error("a test saved the channels")
			}
		})
	}
}

func TestATestOfANewChannelSendsItAsTyped(t *testing.T) {
	f := &fakeChannels{stored: secretChannels()}
	ch := `{"id":"ntfy-2","kind":"ntfy","enabled":true,"ntfy":{"url":"https://ntfy.sh/other","token":"TYPED"}}`
	rec := call(notifyServer(f), http.MethodPost, "/api/notify/test", ch)
	if a := answer(t, rec.Body.Bytes()); !a.OK || len(f.tested) != 1 || f.tested[0].Ntfy.Token != "TYPED" || f.tested[0].Ntfy.URL != "https://ntfy.sh/other" {
		t.Errorf("answer %s, tested %+v", rec.Body, f.tested)
	}
}

func TestWithoutChannelsTheCardHasNoRoutes(t *testing.T) {
	s := &Server{Store: &memStore{}}
	for _, r := range [][2]string{{http.MethodGet, "/api/notify"}, {http.MethodPut, "/api/notify"}, {http.MethodPost, "/api/notify/test"}} {
		if rec := call(s, r[0], r[1], "{}"); rec.Code != http.StatusNotFound && rec.Code != http.StatusMethodNotAllowed {
			t.Errorf("%s %s = %d", r[0], r[1], rec.Code)
		}
	}
}

func mustJSON(t *testing.T, v any) string {
	t.Helper()
	b, err := json.Marshal(v)
	if err != nil {
		t.Fatal(err)
	}
	return string(b)
}
