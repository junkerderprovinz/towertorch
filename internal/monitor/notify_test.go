package monitor

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"net/http/httptest"
	"regexp"
	"slices"
	"testing"
	"time"

	"github.com/junkerderprovinz/parleyport/kit/notify"
)

type scriptCall struct {
	name string
	args []string
}

type recordingRunner chan scriptCall

func (r recordingRunner) Run(_ context.Context, name string, args ...string) error {
	r <- scriptCall{name, args}
	return nil
}

func receive[T any](t *testing.T, ch <-chan T) T {
	t.Helper()
	select {
	case v := <-ch:
		return v
	case <-time.After(5 * time.Second):
		t.Fatal("nothing arrived")
		panic("unreachable")
	}
}

func TestAlertsReachUnraidAndTheWebhookAsBefore(t *testing.T) {
	bodies := make(chan map[string]string, 1)
	hook := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		var got map[string]string
		b, _ := io.ReadAll(r.Body)
		_ = json.Unmarshal(b, &got)
		bodies <- got
	}))
	defer hook.Close()
	script := make(recordingRunner, 1)
	a := Alerts{
		Channels: func() ([]notify.Channel, error) {
			return []notify.Channel{
				{ID: "unraid", Kind: notify.KindUnraid, Enabled: true, On: notify.OnAlways},
				{ID: "webhook", Kind: notify.KindWebhook, Enabled: true, On: notify.OnAlways, TimeoutSeconds: 10,
					Webhook: &notify.Webhook{URL: hook.URL, Method: "POST", Headers: map[string]string{"Content-Type": "application/json"},
						Body: `{"event":"%%title%%","detail":"%%body%%","importance":"%%importance%%"}`}},
			}, nil
		},
		Unraid: script,
	}

	a.Notify(context.Background(), KindWatchdog, "Watchdog gave up", "db: too many restarts (>3/h)", "alert")

	call := receive(t, script)
	want := []string{"-e", "TowerTorch", "-s", "Watchdog gave up", "-d", "db: too many restarts (>3/h)", "-i", "alert"}
	if call.name != notify.UnraidNotifyScript || !slices.Equal(call.args, want) {
		t.Errorf("unraid got %s %q, want %s %q", call.name, call.args, notify.UnraidNotifyScript, want)
	}
	body := receive(t, bodies)
	if body["event"] != "Watchdog gave up" || body["detail"] != "db: too many restarts (>3/h)" || body["importance"] != "alert" {
		t.Errorf("webhook got %v", body)
	}
}

func TestAlertsKeepUnraidsImportance(t *testing.T) {
	for importance, want := range map[string]string{"alert": "alert", "warning": "warning", "normal": "normal", "": "normal"} {
		script := make(recordingRunner, 1)
		a := Alerts{Unraid: script, Channels: func() ([]notify.Channel, error) {
			return []notify.Channel{{ID: "unraid", Kind: notify.KindUnraid, Enabled: true, On: notify.OnAlways}}, nil
		}}
		a.Notify(context.Background(), KindSchedule, "s", "d", importance)
		call := receive(t, script)
		if got := call.args[len(call.args)-1]; got != want {
			t.Errorf("importance %q reached Unraid as %q, want %q", importance, got, want)
		}
	}
}

func TestAlertsWithoutChannelsSendNothing(t *testing.T) {
	script := make(recordingRunner, 1)
	for _, load := range []func() ([]notify.Channel, error){
		func() ([]notify.Channel, error) { return nil, nil },
		func() ([]notify.Channel, error) { return nil, errors.New("flash unreadable") },
	} {
		Alerts{Unraid: script, Channels: load}.Notify(context.Background(), KindWatchdog, "s", "d", "alert")
	}
	select {
	case c := <-script:
		t.Errorf("sent %v", c)
	case <-time.After(200 * time.Millisecond):
	}
}

func TestSendSaysWhichChannelsTookTheAlert(t *testing.T) {
	hook := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) { w.WriteHeader(http.StatusInternalServerError) }))
	defer hook.Close()
	a := Alerts{
		Channels: func() ([]notify.Channel, error) {
			return []notify.Channel{
				{ID: "unraid", Kind: notify.KindUnraid, Enabled: true, On: notify.OnAlways},
				{ID: "hook-1", Name: "Home Assistant", Kind: notify.KindWebhook, Enabled: true, On: notify.OnAlways, TimeoutSeconds: 2,
					Webhook: &notify.Webhook{URL: hook.URL, Method: "POST", Body: `{}`}},
			}, nil
		},
		Unraid: make(recordingRunner, 4),
	}
	sent, failed := a.Send(context.Background(), KindMaintenance, "Maintenance done", "all went through", "normal")
	if sent != 1 || !slices.Equal(failed, []string{"Home Assistant"}) {
		t.Errorf("sent %d, failed %v", sent, failed)
	}
}

func TestSendWithoutChannelsReachesNobody(t *testing.T) {
	a := Alerts{Channels: func() ([]notify.Channel, error) { return nil, nil }}
	if sent, failed := a.Send(context.Background(), KindMaintenance, "x", "y", "normal"); sent != 0 || len(failed) != 0 {
		t.Errorf("sent %d, failed %v", sent, failed)
	}
}

type hand struct {
	took   bool
	events []notify.Event
}

func (h *hand) Hand(_ context.Context, e notify.Event) bool {
	h.events = append(h.events, e)
	return h.took
}

func TestAnAlertTollRollTakesReachesNoChannelOfTowerTorch(t *testing.T) {
	read := 0
	h := &hand{took: true}
	a := Alerts{Hub: h, Channels: func() ([]notify.Channel, error) {
		read++
		return []notify.Channel{{ID: "unraid", Kind: notify.KindUnraid, Enabled: true, On: notify.OnAlways}}, nil
	}, Unraid: make(recordingRunner, 4)}
	if sent, failed := a.Send(context.Background(), KindStartFailed, "Start failed", "plex", "alert"); sent != 1 || len(failed) != 0 || read != 0 {
		t.Errorf("sent %d, failed %v, channels read %d", sent, failed, read)
	}
	want := notify.Event{Kind: KindStartFailed, Severity: notify.SeverityCritical, Title: "Start failed", Body: "plex"}
	if len(h.events) != 1 || h.events[0].Kind != want.Kind || h.events[0].Severity != want.Severity || h.events[0].Title != want.Title || h.events[0].Body != want.Body {
		t.Errorf("handed %+v, want %+v", h.events, want)
	}
}

func TestAnAlertTollRollDoesNotTakeGoesOutAsBefore(t *testing.T) {
	runner := make(recordingRunner, 4)
	a := Alerts{Hub: &hand{}, Channels: func() ([]notify.Channel, error) {
		return []notify.Channel{{ID: "unraid", Kind: notify.KindUnraid, Enabled: true, On: notify.OnAlways}}, nil
	}, Unraid: runner}
	if sent, _ := a.Send(context.Background(), KindStartFailed, "Start failed", "plex", "alert"); sent != 1 {
		t.Fatalf("sent %d", sent)
	}
	if c := receive(t, runner); !slices.Contains(c.args, "Start failed") {
		t.Errorf("%+v", c)
	}
}

func TestTheEndOfAProblemReachesAChannelForProblemsOnly(t *testing.T) {
	runner := make(recordingRunner, 4)
	h := &hand{}
	a := Alerts{Hub: h, Unraid: runner, Channels: func() ([]notify.Channel, error) {
		return []notify.Channel{{ID: "unraid", Kind: notify.KindUnraid, Enabled: true, On: notify.OnFailure}}, nil
	}}
	a.Tell(context.Background(), Alert{Kind: KindRecovered, Subject: "Watchdog: plex is running again", Desc: "plex", Key: "watchdog/plex", Recovery: true})
	if c := receive(t, runner); !slices.Contains(c.args, "Watchdog: plex is running again") {
		t.Errorf("%+v", c)
	}
	if len(h.events) != 1 || !h.events[0].Recovery || h.events[0].Severity != notify.SeveritySuccess || h.events[0].Key != "watchdog/plex" {
		t.Errorf("handed %+v", h.events)
	}
}

func TestAChannelForSomeKindsGetsThoseAlone(t *testing.T) {
	runner := make(recordingRunner, 4)
	a := Alerts{Unraid: runner, Channels: func() ([]notify.Channel, error) {
		return []notify.Channel{{ID: "unraid", Kind: notify.KindUnraid, Enabled: true, On: notify.OnAlways, Events: []string{KindMaintenance}}}, nil
	}}
	if sent, _ := a.Send(context.Background(), KindWatchdog, "Watchdog gave up", "plex", "alert"); sent != 0 {
		t.Errorf("a watchdog alert reached a channel for the maintenance summary alone")
	}
	if sent, _ := a.Send(context.Background(), KindMaintenance, "Maintenance done", "all went through", "normal"); sent != 1 {
		t.Errorf("the maintenance summary did not reach its channel")
	}
	if c := receive(t, runner); !slices.Contains(c.args, "Maintenance done") {
		t.Errorf("%+v", c)
	}
}

func TestEveryKindPassesTollRollsCheck(t *testing.T) {
	shape := regexp.MustCompile(`^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$`)
	for _, k := range append(slices.Clone(kinds), testKind) {
		if !shape.MatchString(k) {
			t.Errorf("TollRoll would refuse the kind %q", k)
		}
	}
}

func TestATestReachesTheChannelAloneWhateverItsSwitchSays(t *testing.T) {
	bodies := make(chan string, 1)
	hook := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		b, _ := io.ReadAll(r.Body)
		bodies <- string(b)
	}))
	defer hook.Close()
	read := 0
	a := Alerts{Channels: func() ([]notify.Channel, error) { read++; return nil, nil }}
	r := a.Test(context.Background(), notify.Channel{ID: "hook", Kind: notify.KindWebhook, Enabled: false, On: notify.OnFailure, Events: []string{KindMaintenance},
		Webhook: &notify.Webhook{URL: hook.URL, Method: "POST", Body: `{"title":"%%title%%"}`}})
	if !r.OK() || r.Code != "" {
		t.Fatalf("result %+v", r)
	}
	if got := receive(t, bodies); got != `{"title":"TowerTorch test"}` {
		t.Errorf("sent %s", got)
	}
	if read != 0 {
		t.Error("a test read the stored channels")
	}
}

func TestATestThatFailsSaysWhy(t *testing.T) {
	hook := httptest.NewServer(http.HandlerFunc(func(http.ResponseWriter, *http.Request) {}))
	addr := hook.URL
	hook.Close()
	for name, c := range map[string]struct {
		ch   notify.Channel
		code string
	}{
		"a server that is gone":     {notify.Channel{ID: "hook", Kind: notify.KindWebhook, Webhook: &notify.Webhook{URL: addr, Method: "POST"}}, notify.CodeRefused},
		"a channel with no address": {notify.Channel{ID: "ntfy", Kind: notify.KindNtfy, Ntfy: &notify.Ntfy{}}, notify.CodeInvalid},
	} {
		r := Alerts{}.Test(context.Background(), c.ch)
		if r.OK() || r.Code != c.code {
			t.Errorf("%s: result %+v, want code %s", name, r, c.code)
		}
	}
}
