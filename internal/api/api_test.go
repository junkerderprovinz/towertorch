package api

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"reflect"
	"strings"
	"testing"

	"github.com/junkerderprovinz/towertorch/internal/hostcpu"
	"github.com/junkerderprovinz/towertorch/internal/iconsrc"
	"github.com/junkerderprovinz/towertorch/internal/model"
	"github.com/junkerderprovinz/towertorch/internal/monitor"
	"github.com/junkerderprovinz/towertorch/internal/tmplicon"
)

// fakeHostMem is what the fake daemon reports, used where /proc/meminfo is
// unreadable.
const fakeHostMem = int64(8) << 30

type fakeDocker struct {
	containers []model.Container
	actions    []string
	limits     model.Limits
}

func (f *fakeDocker) HostMemTotal(context.Context) int64 { return fakeHostMem }

func (f *fakeDocker) List(context.Context) ([]model.Container, error) { return f.containers, nil }
func (f *fakeDocker) Start(_ context.Context, n string) error {
	f.actions = append(f.actions, "start:"+n)
	return nil
}
func (f *fakeDocker) Stop(_ context.Context, n string) error {
	f.actions = append(f.actions, "stop:"+n)
	return nil
}
func (f *fakeDocker) Restart(_ context.Context, n string) error {
	f.actions = append(f.actions, "restart:"+n)
	return nil
}
func (f *fakeDocker) Pause(_ context.Context, n string) error {
	f.actions = append(f.actions, "pause:"+n)
	return nil
}
func (f *fakeDocker) Unpause(_ context.Context, n string) error {
	f.actions = append(f.actions, "unpause:"+n)
	return nil
}
func (f *fakeDocker) Stats(_ context.Context, _ string) (model.Stats, error) {
	return model.Stats{CPUPercent: 12, MemUsed: 100, MemLimit: 1000, MemPercent: 10}, nil
}
func (f *fakeDocker) Limits(_ context.Context, _ string) (model.Limits, error) { return f.limits, nil }
func (f *fakeDocker) UpdateResources(_ context.Context, n string, l model.Limits) error {
	f.actions = append(f.actions, fmt.Sprintf("limits:%s:%d:%d", n, l.MemBytes, l.NanoCPUs))
	f.limits = l
	return nil
}
func (f *fakeDocker) SetRestartPolicy(_ context.Context, n, policy string) error {
	f.actions = append(f.actions, "restart:"+n+":"+policy)
	f.limits.RestartPolicy = policy
	return nil
}

type memStore struct {
	plan model.Plan
	cfg  model.Config
}

func (m *memStore) Load() (model.Plan, error)         { return m.plan, nil }
func (m *memStore) Save(p model.Plan) error           { m.plan = p; return nil }
func (m *memStore) LoadConfig() (model.Config, error) { return m.cfg, nil }
func (m *memStore) SaveConfig(c model.Config) error   { m.cfg = c; return nil }
func (m *memStore) MergeUISettings(ch map[string]*string) error {
	if m.cfg.UISettings == nil {
		m.cfg.UISettings = map[string]string{}
	}
	for k, v := range ch {
		if v == nil {
			delete(m.cfg.UISettings, k)
		} else {
			m.cfg.UISettings[k] = *v
		}
	}
	return nil
}

type fakeRunner struct{ ran bool }

func (f *fakeRunner) Run(context.Context, model.Plan) model.RunResult {
	f.ran = true
	return model.RunResult{Nodes: []model.NodeResult{{Name: "gluetun", State: model.StateReady}}}
}

func newServer() (*Server, http.Handler) {
	s := &Server{
		Docker: &fakeDocker{containers: []model.Container{{Name: "gluetun", State: "running"}}},
		Store:  &memStore{},
		Runner: &fakeRunner{},
	}
	return s, s.Handler()
}

func TestState(t *testing.T) {
	_, h := newServer()
	req := httptest.NewRequest("GET", "/api/state", nil)
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	if rec.Code != 200 {
		t.Fatalf("state code = %d", rec.Code)
	}
	var resp stateResp
	if err := json.Unmarshal(rec.Body.Bytes(), &resp); err != nil {
		t.Fatalf("decode: %v", err)
	}
	if len(resp.Containers) != 1 || resp.Containers[0].Name != "gluetun" {
		t.Fatalf("containers wrong: %+v", resp.Containers)
	}
}

func TestStateNamesTheKitsComponents(t *testing.T) {
	_, h := newServer()
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, httptest.NewRequest("GET", "/api/state", nil))
	var resp struct {
		Components []struct {
			Name       string `json:"name"`
			Version    string `json:"version"`
			RepoURL    string `json:"repoUrl"`
			LicenseURL string `json:"licenseUrl"`
		} `json:"components"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &resp); err != nil {
		t.Fatalf("decode: %v", err)
	}
	got := map[string]string{}
	for _, c := range resp.Components {
		if c.RepoURL == "" || c.LicenseURL == "" {
			t.Errorf("%s comes without its repository or licence: %+v", c.Name, c)
		}
		got[c.Name] = c.Version
	}
	if !strings.HasPrefix(got["age"], "v1.") || !strings.HasPrefix(got["Yggdrasil"], "v0.") {
		t.Errorf("components = %v, want age and Yggdrasil with the versions the build carries", got)
	}
}

func TestPutPlanValid(t *testing.T) {
	_, h := newServer()
	plan := model.Plan{Nodes: []model.Node{{Name: "db"}, {Name: "app", After: []string{"db"}}}}
	body, _ := json.Marshal(plan)
	req := httptest.NewRequest("PUT", "/api/plan", bytes.NewReader(body))
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	if rec.Code != 200 {
		t.Fatalf("valid plan should save (200), got %d: %s", rec.Code, rec.Body)
	}
}

func TestPutPlanRejectsCycle(t *testing.T) {
	_, h := newServer()
	plan := model.Plan{Nodes: []model.Node{{Name: "a", After: []string{"b"}}, {Name: "b", After: []string{"a"}}}}
	body, _ := json.Marshal(plan)
	req := httptest.NewRequest("PUT", "/api/plan", bytes.NewReader(body))
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	if rec.Code != 400 {
		t.Fatalf("a cyclic plan must be rejected (400), got %d", rec.Code)
	}
}

func TestApply(t *testing.T) {
	s, h := newServer()
	s.Store.(*memStore).plan = model.Plan{Nodes: []model.Node{{Name: "gluetun"}}}
	req := httptest.NewRequest("POST", "/api/apply", nil)
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	if rec.Code != 200 {
		t.Fatalf("apply code = %d", rec.Code)
	}
	if !s.Runner.(*fakeRunner).ran {
		t.Fatal("apply did not invoke the runner")
	}
	req2 := httptest.NewRequest("GET", "/api/state", nil)
	rec2 := httptest.NewRecorder()
	h.ServeHTTP(rec2, req2)
	var resp stateResp
	_ = json.Unmarshal(rec2.Body.Bytes(), &resp)
	if len(resp.LastRun.Nodes) != 1 || resp.LastRun.Nodes[0].State != model.StateReady {
		t.Fatalf("last_run not surfaced after apply: %+v", resp.LastRun)
	}
}

type planRunner struct{ plan model.Plan }

func (p *planRunner) Run(_ context.Context, plan model.Plan) model.RunResult {
	p.plan = plan
	return model.RunResult{}
}

func TestApplyWaitsForTheNetworkProvider(t *testing.T) {
	pr := &planRunner{}
	s := &Server{
		Docker: &fakeDocker{containers: []model.Container{
			{ID: "1556d555d529", Name: "gluetun"},
			{Name: "qbittorrent", NetworkMode: "container:1556d555d529"},
		}},
		Store:  &memStore{plan: model.Plan{Nodes: []model.Node{{Name: "qbittorrent"}}}},
		Runner: pr,
	}
	s.Handler().ServeHTTP(httptest.NewRecorder(), httptest.NewRequest("POST", "/api/apply", nil))
	if len(pr.plan.Nodes) != 1 || !reflect.DeepEqual(pr.plan.Nodes[0].After, []string{"gluetun"}) {
		t.Fatalf("qbittorrent should wait for gluetun, ran %+v", pr.plan.Nodes)
	}
	if after := s.Store.(*memStore).plan.Nodes[0].After; len(after) != 0 {
		t.Fatalf("the saved plan was changed: %v", after)
	}
}

type resultRunner struct{ res model.RunResult }

func (r resultRunner) Run(context.Context, model.Plan) model.RunResult { return r.res }

type sentAlert struct {
	kind, subject, desc, importance string
}

type fakeNotifier struct{ sent []sentAlert }

func (f *fakeNotifier) Notify(_ context.Context, kind, subject, desc, importance string) {
	f.sent = append(f.sent, sentAlert{kind, subject, desc, importance})
}

func applyWith(t *testing.T, nodes ...model.NodeResult) *fakeNotifier {
	t.Helper()
	nt := &fakeNotifier{}
	s := &Server{
		Docker:   &fakeDocker{},
		Store:    &memStore{},
		Runner:   resultRunner{model.RunResult{Nodes: nodes}},
		Notifier: nt,
	}
	rec := httptest.NewRecorder()
	s.Handler().ServeHTTP(rec, httptest.NewRequest("POST", "/api/apply", nil))
	if rec.Code != 200 {
		t.Fatalf("apply code = %d", rec.Code)
	}
	return nt
}

func TestApplyAlertsWhenAStartFails(t *testing.T) {
	nt := applyWith(t,
		model.NodeResult{Name: "db", State: model.StateFailed, Reason: "not ready within timeout"},
		model.NodeResult{Name: "app", State: model.StateSkipped, Reason: "dependency db did not come up"},
		model.NodeResult{Name: "web", State: model.StateReady},
	)
	if len(nt.sent) != 1 {
		t.Fatalf("want one alert, got %+v", nt.sent)
	}
	a := nt.sent[0]
	if a.kind != monitor.KindStartFailed || a.subject != "Start failed" || a.importance != "alert" {
		t.Fatalf("alert = %+v", a)
	}
	if !strings.Contains(a.desc, "db: not ready within timeout") || !strings.Contains(a.desc, "app: dependency db did not come up") {
		t.Fatalf("alert should name each container that did not come up: %q", a.desc)
	}
	if strings.Contains(a.desc, "web") {
		t.Fatalf("a ready container does not belong in the alert: %q", a.desc)
	}
}

func TestApplyWarnsWhenAStartIsDegraded(t *testing.T) {
	nt := applyWith(t, model.NodeResult{Name: "db", State: model.StateDegraded, Reason: "no healthy status"})
	if len(nt.sent) != 1 || nt.sent[0].importance != "warning" {
		t.Fatalf("want one warning, got %+v", nt.sent)
	}
}

func TestApplyStaysQuietWithoutAFailedStart(t *testing.T) {
	if nt := applyWith(t, model.NodeResult{Name: "db", State: model.StateReady}); len(nt.sent) != 0 {
		t.Fatalf("a clean run sent %+v", nt.sent)
	}
	if nt := applyWith(t, model.NodeResult{Name: "db", State: model.StateSkipped, Reason: "run cancelled"}); len(nt.sent) != 0 {
		t.Fatalf("a cancelled run sent %+v", nt.sent)
	}
}

func TestAction(t *testing.T) {
	s, h := newServer()
	body, _ := json.Marshal(map[string]string{"name": "gluetun", "action": "restart"})
	req := httptest.NewRequest("POST", "/api/action", bytes.NewReader(body))
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	if rec.Code != 200 {
		t.Fatalf("action code = %d: %s", rec.Code, rec.Body)
	}
	acts := s.Docker.(*fakeDocker).actions
	if len(acts) != 1 || acts[0] != "restart:gluetun" {
		t.Fatalf("expected [restart:gluetun], got %v", acts)
	}
}

func TestActionUnknownContainer(t *testing.T) {
	_, h := newServer()
	body, _ := json.Marshal(map[string]string{"name": "ghost", "action": "stop"})
	req := httptest.NewRequest("POST", "/api/action", bytes.NewReader(body))
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	if rec.Code != 400 {
		t.Fatalf("an unknown container must be rejected (400), got %d", rec.Code)
	}
}

func TestActionUnknownVerb(t *testing.T) {
	_, h := newServer()
	body, _ := json.Marshal(map[string]string{"name": "gluetun", "action": "explode"})
	req := httptest.NewRequest("POST", "/api/action", bytes.NewReader(body))
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	if rec.Code != 400 {
		t.Fatalf("an unknown verb must be rejected (400), got %d", rec.Code)
	}
}

func TestStatsEndpoint(t *testing.T) {
	_, h := newServer()
	req := httptest.NewRequest("GET", "/api/stats", nil)
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	if rec.Code != 200 {
		t.Fatalf("stats code = %d", rec.Code)
	}
	var m map[string]model.Stats
	if err := json.Unmarshal(rec.Body.Bytes(), &m); err != nil {
		t.Fatalf("decode: %v", err)
	}
	if st, ok := m["gluetun"]; !ok || st.CPUPercent != 12 {
		t.Fatalf("stats for the running container missing/wrong: %+v", m)
	}
}

func TestLimitsSetGetAndValidate(t *testing.T) {
	s, h := newServer()
	body, _ := json.Marshal(map[string]any{"name": "gluetun", "mem_bytes": 1073741824, "nano_cpus": 1500000000})
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, httptest.NewRequest("POST", "/api/limits", bytes.NewReader(body)))
	if rec.Code != 200 {
		t.Fatalf("set limits code = %d: %s", rec.Code, rec.Body)
	}
	fd := s.Docker.(*fakeDocker)
	if len(fd.actions) != 1 || fd.actions[0] != "limits:gluetun:1073741824:1500000000" {
		t.Fatalf("update not recorded: %v", fd.actions)
	}
	bad, _ := json.Marshal(map[string]any{"name": "ghost", "mem_bytes": 1})
	rec2 := httptest.NewRecorder()
	h.ServeHTTP(rec2, httptest.NewRequest("POST", "/api/limits", bytes.NewReader(bad)))
	if rec2.Code != 400 {
		t.Fatalf("unknown container must be 400, got %d", rec2.Code)
	}
	rec3 := httptest.NewRecorder()
	h.ServeHTTP(rec3, httptest.NewRequest("GET", "/api/limits?name=gluetun", nil))
	if rec3.Code != 200 {
		t.Fatalf("get limits code = %d", rec3.Code)
	}
	var lim model.Limits
	if err := json.Unmarshal(rec3.Body.Bytes(), &lim); err != nil {
		t.Fatalf("decode: %v", err)
	}
	if lim.MemBytes != 1073741824 || lim.NanoCPUs != 1500000000 {
		t.Fatalf("limits wrong: %+v", lim)
	}
}

// The expected totals come from the same hostcpu functions the handler uses, so
// the test holds on any OS and on Linux proves the real host totals are sent.
func TestLimitsRemoveSendsHostTotals(t *testing.T) {
	s, h := newServer()
	body, _ := json.Marshal(map[string]any{"name": "gluetun", "remove_mem": true, "remove_cpu": true})
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, httptest.NewRequest("POST", "/api/limits", bytes.NewReader(body)))
	if rec.Code != 200 {
		t.Fatalf("remove limits code = %d: %s", rec.Code, rec.Body)
	}
	wantMem := hostcpu.MemTotal()
	if wantMem == 0 {
		wantMem = fakeHostMem
	}
	wantCPU := int64(hostcpu.Count()) * 1e9
	fd := s.Docker.(*fakeDocker)
	want := fmt.Sprintf("limits:gluetun:%d:%d", wantMem, wantCPU)
	if len(fd.actions) != 1 || fd.actions[0] != want {
		t.Fatalf("remove must send host totals %q, got %v", want, fd.actions)
	}
}

func TestLimitsDualWriteStripsTemplateConflicts(t *testing.T) {
	s, h := newServer()
	dir := t.TempDir()
	s.TemplatesDir = dir
	f := filepath.Join(dir, "my-gluetun.xml")
	tmpl := `<Container><Name>gluetun</Name><ExtraParams>--restart=always -m 1g --memory-swap=4g --cpu-shares 512 --cpuset-cpus 0-7</ExtraParams></Container>`
	if err := os.WriteFile(f, []byte(tmpl), 0o644); err != nil {
		t.Fatal(err)
	}
	body, _ := json.Marshal(map[string]any{"name": "gluetun", "mem_bytes": 1073741824, "nano_cpus": 2000000000})
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, httptest.NewRequest("POST", "/api/limits", bytes.NewReader(body)))
	if rec.Code != 200 {
		t.Fatalf("set limits code = %d: %s", rec.Code, rec.Body)
	}
	got, _ := os.ReadFile(f)
	for _, gone := range []string{"-m 1g", "--memory-swap", "--cpu-shares", "--cpuset-cpus", "0-7"} {
		if strings.Contains(string(got), gone) {
			t.Fatalf("conflicting template flag %q must be stripped:\n%s", gone, got)
		}
	}
	for _, want := range []string{"--restart=always", "--memory=1G", "--cpus=2"} {
		if !strings.Contains(string(got), want) {
			t.Fatalf("missing %q in rewritten template:\n%s", want, got)
		}
	}
}

func TestLimitsWriteMemoryToTemplateInHumanUnits(t *testing.T) {
	for _, tc := range []struct {
		name     string
		memBytes int64
		old      string
		want     string
		wantLive int64
	}{
		{"2 GB over the byte form", 2147483648, "--memory=2147483648", "--memory=2G", 2147483648},
		{"half a GB", 536870912, "--memory=4G", "--memory=512M", 536870912},
		{"1.33 GB rounds to a whole megabyte", 1428076954, "", "--memory=1362M", 1362 << 20},
	} {
		t.Run(tc.name, func(t *testing.T) {
			s, h := newServer()
			dir := t.TempDir()
			s.TemplatesDir = dir
			f := filepath.Join(dir, "my-gluetun.xml")
			tmpl := `<Container><Name>gluetun</Name><ExtraParams>--restart=always ` + tc.old + `</ExtraParams></Container>`
			if err := os.WriteFile(f, []byte(tmpl), 0o644); err != nil {
				t.Fatal(err)
			}
			body, _ := json.Marshal(map[string]any{"name": "gluetun", "mem_bytes": tc.memBytes})
			rec := httptest.NewRecorder()
			h.ServeHTTP(rec, httptest.NewRequest("POST", "/api/limits", bytes.NewReader(body)))
			if rec.Code != 200 {
				t.Fatalf("set limits code = %d: %s", rec.Code, rec.Body)
			}
			got, _ := os.ReadFile(f)
			if !strings.Contains(string(got), tc.want) || strings.Count(string(got), "--memory") != 1 {
				t.Fatalf("want a single %q in the template:\n%s", tc.want, got)
			}
			fd := s.Docker.(*fakeDocker)
			if live := fmt.Sprintf("limits:gluetun:%d:0", tc.wantLive); len(fd.actions) != 1 || fd.actions[0] != live {
				t.Fatalf("live update must match the template, want %q, got %v", live, fd.actions)
			}
		})
	}
}

func TestLimitsBulk(t *testing.T) {
	s, h := newServer()
	s.Docker.(*fakeDocker).limits = model.Limits{MemBytes: 2147483648, NanoCPUs: 2000000000, CpusetCPUs: "0-1"}
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, httptest.NewRequest("GET", "/api/limits", nil))
	if rec.Code != 200 {
		t.Fatalf("bulk limits code = %d: %s", rec.Code, rec.Body)
	}
	var all map[string]model.Limits
	if err := json.Unmarshal(rec.Body.Bytes(), &all); err != nil {
		t.Fatalf("decode bulk: %v", err)
	}
	g, ok := all["gluetun"]
	if !ok || g.MemBytes != 2147483648 || g.CpusetCPUs != "0-1" {
		t.Fatalf("bulk limits map wrong: %+v", all)
	}
}

func TestRestartPolicySetValidateAndTemplate(t *testing.T) {
	s, h := newServer()
	dir := t.TempDir()
	s.TemplatesDir = dir
	f := filepath.Join(dir, "my-gluetun.xml")
	tmpl := `<Container><Name>gluetun</Name><ExtraParams>--restart=no --memory=1073741824</ExtraParams></Container>`
	if err := os.WriteFile(f, []byte(tmpl), 0o644); err != nil {
		t.Fatal(err)
	}
	body, _ := json.Marshal(map[string]any{"name": "gluetun", "policy": "unless-stopped"})
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, httptest.NewRequest("POST", "/api/restartpolicy", bytes.NewReader(body)))
	if rec.Code != 200 {
		t.Fatalf("set restart policy code = %d: %s", rec.Code, rec.Body)
	}
	var resp map[string]any
	if err := json.Unmarshal(rec.Body.Bytes(), &resp); err != nil {
		t.Fatalf("decode: %v", err)
	}
	if resp["after_policy"] != "unless-stopped" {
		t.Fatalf("verify re-read wrong: %+v", resp)
	}
	fd := s.Docker.(*fakeDocker)
	if len(fd.actions) != 1 || fd.actions[0] != "restart:gluetun:unless-stopped" {
		t.Fatalf("live update not recorded: %v", fd.actions)
	}
	got, _ := os.ReadFile(f)
	if strings.Contains(string(got), "--restart=no") {
		t.Fatalf("old --restart must be replaced:\n%s", got)
	}
	for _, want := range []string{"--restart=unless-stopped", "--memory=1073741824"} {
		if !strings.Contains(string(got), want) {
			t.Fatalf("missing %q in rewritten template:\n%s", want, got)
		}
	}
	bad, _ := json.Marshal(map[string]any{"name": "gluetun", "policy": "sometimes"})
	rec2 := httptest.NewRecorder()
	h.ServeHTTP(rec2, httptest.NewRequest("POST", "/api/restartpolicy", bytes.NewReader(bad)))
	if rec2.Code != 400 {
		t.Fatalf("invalid policy must be 400, got %d", rec2.Code)
	}
	ghost, _ := json.Marshal(map[string]any{"name": "ghost", "policy": "always"})
	rec3 := httptest.NewRecorder()
	h.ServeHTTP(rec3, httptest.NewRequest("POST", "/api/restartpolicy", bytes.NewReader(ghost)))
	if rec3.Code != 400 {
		t.Fatalf("unknown container must be 400, got %d", rec3.Code)
	}
	if len(fd.actions) != 1 {
		t.Fatalf("invalid/unknown must not touch the socket: %v", fd.actions)
	}
}

func TestConfigPutGetAndValidate(t *testing.T) {
	s, h := newServer()
	cfg := model.Config{
		Schedules: []model.Schedule{{Name: "gluetun", Action: "restart", Time: "03:00", Enabled: true}},
		Watchdogs: []model.Watchdog{{Name: "gluetun", Enabled: true, OnUnhealthy: true, MaxRestarts: 3}},
		Notify:    model.Notify{Unraid: true, Webhook: "https://example.test/hook"},
	}
	body, _ := json.Marshal(cfg)
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, httptest.NewRequest("PUT", "/api/config", bytes.NewReader(body)))
	if rec.Code != 200 {
		t.Fatalf("put config = %d: %s", rec.Code, rec.Body)
	}
	if len(s.Store.(*memStore).cfg.Schedules) != 1 {
		t.Fatalf("config not stored: %+v", s.Store.(*memStore).cfg)
	}
	bad, _ := json.Marshal(model.Config{Schedules: []model.Schedule{{Name: "x", Action: "explode", Time: "03:00"}}})
	rec2 := httptest.NewRecorder()
	h.ServeHTTP(rec2, httptest.NewRequest("PUT", "/api/config", bytes.NewReader(bad)))
	if rec2.Code != 400 {
		t.Fatalf("bad action should be 400, got %d", rec2.Code)
	}
	badTime, _ := json.Marshal(model.Config{Schedules: []model.Schedule{{Name: "x", Action: "start", Time: "9:00"}}})
	rec2b := httptest.NewRecorder()
	h.ServeHTTP(rec2b, httptest.NewRequest("PUT", "/api/config", bytes.NewReader(badTime)))
	if rec2b.Code != 400 {
		t.Fatalf("bad time should be 400, got %d", rec2b.Code)
	}
	rec3 := httptest.NewRecorder()
	h.ServeHTTP(rec3, httptest.NewRequest("GET", "/api/config", nil))
	var got model.Config
	_ = json.Unmarshal(rec3.Body.Bytes(), &got)
	if len(got.Watchdogs) != 1 || got.Notify.Webhook != "https://example.test/hook" {
		t.Fatalf("config get wrong: %+v", got)
	}
}

func TestConfigIdleStopValidation(t *testing.T) {
	s, h := newServer()
	put := func(cfg model.Config) int {
		body, _ := json.Marshal(cfg)
		rec := httptest.NewRecorder()
		h.ServeHTTP(rec, httptest.NewRequest("PUT", "/api/config", bytes.NewReader(body)))
		return rec.Code
	}
	if code := put(model.Config{IdleStops: []model.IdleStop{{Name: "jelly", Enabled: true, IdleMinutes: 30, CPUThresholdPct: 5}}}); code != 200 {
		t.Fatalf("valid idle-stop should be 200, got %d", code)
	}
	if len(s.Store.(*memStore).cfg.IdleStops) != 1 {
		t.Fatalf("idle-stop not stored: %+v", s.Store.(*memStore).cfg)
	}
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, httptest.NewRequest("GET", "/api/config", nil))
	var got model.Config
	_ = json.Unmarshal(rec.Body.Bytes(), &got)
	if len(got.IdleStops) != 1 || got.IdleStops[0].Name != "jelly" || got.IdleStops[0].IdleMinutes != 30 {
		t.Fatalf("idle-stop did not round-trip: %+v", got.IdleStops)
	}
	if code := put(model.Config{IdleStops: []model.IdleStop{{Name: "", Enabled: true, IdleMinutes: 30}}}); code != 400 {
		t.Fatalf("empty name should be 400, got %d", code)
	}
	if code := put(model.Config{IdleStops: []model.IdleStop{{Name: "x", IdleMinutes: 999999}}}); code != 400 {
		t.Fatalf("out-of-range minutes should be 400, got %d", code)
	}
	if code := put(model.Config{IdleStops: []model.IdleStop{{Name: "x", IdleMinutes: 30, CPUThresholdPct: 150}}}); code != 400 {
		t.Fatalf("threshold > 100 should be 400, got %d", code)
	}
	if code := put(model.Config{IdleStops: []model.IdleStop{{Name: "x", IdleMinutes: 30, CPUThresholdPct: -1}}}); code != 400 {
		t.Fatalf("negative threshold should be 400, got %d", code)
	}
}

func TestPutUISettingsMergesAndDeletes(t *testing.T) {
	s, h := newServer()
	s.Store.(*memStore).cfg = model.Config{
		Schedules:  []model.Schedule{{Name: "db", Action: "start", Time: "06:00"}},
		UISettings: map[string]string{"tt.accent": "#FCC419", "tt.rainbow": "1", "tt.view": "grid"},
	}
	req := httptest.NewRequest("PUT", "/api/uisettings", strings.NewReader(`{"tt.accent":"#1D99F3","tt.rainbow":null,"ttp.badges":"0"}`))
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	if rec.Code != 200 {
		t.Fatalf("merge code = %d: %s", rec.Code, rec.Body)
	}
	cfg := s.Store.(*memStore).cfg
	want := map[string]string{"tt.accent": "#1D99F3", "tt.view": "grid", "ttp.badges": "0"}
	if len(cfg.UISettings) != len(want) {
		t.Fatalf("ui settings = %v, want %v", cfg.UISettings, want)
	}
	for k, v := range want {
		if cfg.UISettings[k] != v {
			t.Errorf("%s = %q, want %q", k, cfg.UISettings[k], v)
		}
	}
	if len(cfg.Schedules) != 1 {
		t.Errorf("the merge touched the schedules: %+v", cfg.Schedules)
	}
}

func TestPutUISettingsRejectsForeignKeys(t *testing.T) {
	_, h := newServer()
	for _, body := range []string{`{"schedules":"x"}`, `{"tt.x":"` + strings.Repeat("a", 4097) + `"}`, `not json`} {
		req := httptest.NewRequest("PUT", "/api/uisettings", strings.NewReader(body))
		rec := httptest.NewRecorder()
		h.ServeHTTP(rec, req)
		if rec.Code != 400 {
			t.Errorf("%.30s: code = %d, want 400", body, rec.Code)
		}
	}
}

func TestBugReportIsARedactedDownload(t *testing.T) {
	s, h := newServer()
	dir := t.TempDir()
	logFile := filepath.Join(dir, "tt.log")
	if err := os.WriteFile(logFile, []byte("webhook https://hooks.example/abc/SECRETPATH failed\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	s.Version = "v1.2.0"
	s.Diag.LogFile = logFile
	s.Store.(*memStore).cfg.Notify.Webhook = "https://hooks.example/abc/SECRETPATH"
	s.Store.(*memStore).plan = model.Plan{Nodes: []model.Node{{Name: "db", Probe: model.Probe{Kind: model.ProbeExec, Command: "pg_isready --password=hunter2"}}}}

	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, httptest.NewRequest("GET", "/api/bugreport", nil))
	if rec.Code != http.StatusOK {
		t.Fatalf("code = %d", rec.Code)
	}
	if cd := rec.Header().Get("Content-Disposition"); !strings.HasPrefix(cd, `attachment; filename="towertorch-bugreport-`) {
		t.Errorf("Content-Disposition = %q", cd)
	}
	body := rec.Body.String()
	if strings.Contains(body, "SECRETPATH") || strings.Contains(body, "hunter2") {
		t.Errorf("the report leaks a secret:\n%s", body)
	}
	if !strings.Contains(body, "Engine:  v1.2.0") || !strings.Contains(body, `"name": "db"`) {
		t.Errorf("the report lacks the version or the plan:\n%s", body)
	}
}

type fakeIcons struct{ svg []byte }

func (f fakeIcons) Resolve([]string) map[string]iconsrc.Result { return nil }
func (f fakeIcons) SVG(string) ([]byte, string, bool)          { return f.svg, iconsrc.KindGlyph, true }

// An icon comes from a third-party CDN and is served on the WebGUI's origin, so
// opening its URL directly must not run anything inside it.
func TestIconSVGIsSandboxed(t *testing.T) {
	s, h := newServer()
	s.Icons = fakeIcons{svg: []byte(`<svg xmlns="http://www.w3.org/2000/svg"/>`)}
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, httptest.NewRequest("GET", "/api/iconsvg?name=plex", nil))
	if rec.Code != http.StatusOK {
		t.Fatalf("code = %d", rec.Code)
	}
	want := map[string]string{
		"Content-Type":            "image/svg+xml",
		"Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
		"X-Content-Type-Options":  "nosniff",
	}
	for k, v := range want {
		if got := rec.Header().Get(k); got != v {
			t.Errorf("%s = %q, want %q", k, got, v)
		}
	}
}

type cachedIcons map[string]iconsrc.Result

func (c cachedIcons) Resolve(names []string) map[string]iconsrc.Result {
	out := map[string]iconsrc.Result{}
	for _, n := range names {
		out[n] = c[n]
	}
	return out
}
func (c cachedIcons) SVG(string) ([]byte, string, bool) { return nil, "", false }

type fakeOwners map[string]string

func (f fakeOwners) Check([]string) map[string]string { return f }

// The browser learns which containers show an icon their user set in the same answer
// that carries the curated icons, and a name whose template default is still being
// looked up waits like a pending icon, so it never shows the curated logo first.
func TestIconsCarryTheUsersOwnIcon(t *testing.T) {
	s, h := newServer()
	curated := iconsrc.Result{Kind: iconsrc.KindColor, Source: iconsrc.SrcDashboard, Slug: "x"}
	s.Icons = cachedIcons{"crowdsec": curated, "plex": curated, "sonarr": curated}
	s.TemplateIcons = fakeOwners{"crowdsec": tmplicon.Own, "plex": tmplicon.Pending}
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, httptest.NewRequest("POST", "/api/icons", strings.NewReader(`{"names":["crowdsec","plex","sonarr"]}`)))
	var got map[string]iconsrc.Result
	if err := json.Unmarshal(rec.Body.Bytes(), &got); err != nil {
		t.Fatalf("decode: %v (%s)", err, rec.Body.String())
	}
	if r := got["crowdsec"]; !r.Own || r.Kind != iconsrc.KindColor {
		t.Errorf("crowdsec = %+v, want the curated answer marked own", r)
	}
	if r := got["plex"]; r.Own || r.Kind != iconsrc.KindPending {
		t.Errorf("plex = %+v, want pending", r)
	}
	if r := got["sonarr"]; r.Own || r != curated {
		t.Errorf("sonarr = %+v, want the curated answer untouched", r)
	}
	if !strings.Contains(rec.Body.String(), `"own":true`) || strings.Count(rec.Body.String(), `"own"`) != 1 {
		t.Errorf("only the own icon carries the field: %s", rec.Body.String())
	}
}

// A container whose image the browser knows is looked up as that app, while the
// check for an icon its user set still goes by the container's own name.
func TestIconsLookUpTheAppTheImageRuns(t *testing.T) {
	s, h := newServer()
	jelly := iconsrc.Result{Kind: iconsrc.KindGlyph, Source: iconsrc.SrcSimple, Slug: "jellyfin"}
	s.Icons = cachedIcons{"jellyfin": jelly, "films": {Kind: iconsrc.KindNone}, "backup": {Kind: iconsrc.KindNone}}
	s.TemplateIcons = fakeOwners{"films": tmplicon.Own}
	rec := httptest.NewRecorder()
	body := `{"names":["films","media","backup"],"apps":{"films":"jellyfin","media":"jellyfin"}}`
	h.ServeHTTP(rec, httptest.NewRequest("POST", "/api/icons", strings.NewReader(body)))
	var got map[string]iconsrc.Result
	if err := json.Unmarshal(rec.Body.Bytes(), &got); err != nil {
		t.Fatalf("decode: %v (%s)", err, rec.Body.String())
	}
	if r := got["media"]; r != jelly {
		t.Errorf("media = %+v, want the app's answer", r)
	}
	if r := got["films"]; !r.Own || r.Kind != iconsrc.KindGlyph {
		t.Errorf("films = %+v, want the app's answer marked own by its name", r)
	}
	if r := got["backup"]; r.Kind != iconsrc.KindNone {
		t.Errorf("backup = %+v, want its own name looked up", r)
	}
	if _, ok := got["jellyfin"]; ok || len(got) != 3 {
		t.Errorf("the answer is keyed by the names asked for: %s", rec.Body.String())
	}
}

func TestFolderImportResolvesAgainstTheLiveContainers(t *testing.T) {
	s, h := newServer()
	s.FolderRoot = t.TempDir()
	dir := filepath.Join(s.FolderRoot, "folder.view3")
	if err := os.MkdirAll(dir, 0o755); err != nil {
		t.Fatal(err)
	}
	cfg := `{"f1":{"name":"VPN","regex":"","containers":["gluetun","gone"],"settings":{},"actions":[]}}`
	if err := os.WriteFile(filepath.Join(dir, "docker.json"), []byte(cfg), 0o644); err != nil {
		t.Fatal(err)
	}
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, httptest.NewRequest("GET", "/api/folderimport", nil))
	if rec.Code != http.StatusOK {
		t.Fatalf("code = %d: %s", rec.Code, rec.Body.String())
	}
	want := `{"folders":[{"id":"f1","name":"VPN","members":["gluetun"],"gone":["gone"]}]}`
	if got := strings.TrimSpace(rec.Body.String()); got != want {
		t.Fatalf("body = %s, want %s", got, want)
	}
}

func TestFolderImportWithNothingToTakeOverIsAnEmptyList(t *testing.T) {
	s, h := newServer()
	s.FolderRoot = t.TempDir()
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, httptest.NewRequest("GET", "/api/folderimport", nil))
	if rec.Code != http.StatusOK || strings.TrimSpace(rec.Body.String()) != `{"folders":[]}` {
		t.Fatalf("code = %d, body = %s", rec.Code, rec.Body.String())
	}
}
