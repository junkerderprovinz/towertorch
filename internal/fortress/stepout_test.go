package fortress

import (
	"errors"
	"net/http/httptest"
	"os"
	"path/filepath"
	"testing"

	kitfortress "github.com/junkerderprovinz/parleyport/kit/fortress"
	"github.com/junkerderprovinz/parleyport/kit/group"
	"github.com/junkerderprovinz/parleyport/kit/member"
	"github.com/junkerderprovinz/parleyport/kit/phrase"
	"github.com/junkerderprovinz/parleyport/kit/relay"
)

func TestTowerTorchStepsOutAndRejoinsWithoutThePhrase(t *testing.T) {
	srv := httptest.NewServer(relay.New())
	t.Cleanup(srv.CloseClientConnections)
	t.Cleanup(srv.Close)
	secret, w, err := phrase.New()
	if err != nil {
		t.Fatal(err)
	}
	ident, err := member.NewIdentity(member.KindInstance)
	if err != nil {
		t.Fatal(err)
	}
	vault, err := kitfortress.Open(kitfortress.Config{
		App: kitfortress.App{ID: "bombvault", Name: "BombVault", Version: "1.0.0"}, Secret: secret, Identity: ident,
		Self: group.Self{Name: "Tower", Deployment: "container"}, Relay: group.RelayOwn, RelayURL: srv.URL, Store: &memStore{},
	})
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = vault.Close() })
	d := &Door{Dir: filepath.Join(t.TempDir(), "fortress"), App: towertorch, Device: "Tower", Relay: srv.URL}
	t.Cleanup(func() { _ = d.Close() })
	if err := d.Enter(w); err != nil {
		t.Fatal(err)
	}
	listed := func() bool {
		for _, m := range vault.Members() {
			if m.App.ID == "towertorch" {
				return true
			}
		}
		return false
	}
	waitFor(t, "BombVault to know TowerTorch", listed)

	if err := d.StepOut(); err != nil {
		t.Fatal(err)
	}
	if listed() {
		t.Error("BombVault still lists TowerTorch after it stepped out")
	}
	if device, in := d.Joined(); !in || device != "Tower" || !d.SteppedOut() {
		t.Errorf("stepped out: joined %q %v, out %v", device, in, d.SteppedOut())
	}
	if len(d.Members()) != 0 {
		t.Error("a TowerTorch that stepped out still lists members")
	}

	if err := d.Rejoin(); err != nil {
		t.Fatal(err)
	}
	if d.SteppedOut() {
		t.Error("still stepped out after rejoining")
	}
	waitFor(t, "BombVault to list TowerTorch again", listed)
}

func TestTowerTorchStaysOutAcrossARestart(t *testing.T) {
	dir := filepath.Join(t.TempDir(), "fortress")
	d := &Door{Dir: dir, App: towertorch, Device: "Tower", Relay: "off"}
	if err := d.Enter(words(t)); err != nil {
		t.Fatal(err)
	}
	if err := d.StepOut(); err != nil {
		t.Fatal(err)
	}
	_ = d.Close()

	var opened *Membership
	again := &Door{Dir: dir, App: towertorch, Changed: func(m *Membership) { opened = m }}
	if err := again.Open(); err != nil {
		t.Fatal(err)
	}
	if device, in := again.Joined(); !in || device != "Tower" || !again.SteppedOut() || opened != nil {
		t.Fatalf("after a restart: joined %q %v, out %v, opened %v", device, in, again.SteppedOut(), opened)
	}
	if err := again.Rejoin(); err != nil || opened == nil {
		t.Fatalf("rejoin = %v, opened %v", err, opened)
	}
	_ = again.Close()
}

func TestLeavingWhileSteppedOutForgetsTheFortress(t *testing.T) {
	dir := filepath.Join(t.TempDir(), "fortress")
	d := &Door{Dir: dir, App: towertorch, Device: "Tower", Relay: "off"}
	if err := d.Enter(words(t)); err != nil {
		t.Fatal(err)
	}
	if err := d.StepOut(); err != nil {
		t.Fatal(err)
	}
	if err := d.Leave(); err != nil {
		t.Fatal(err)
	}
	if _, in := d.Joined(); in || d.SteppedOut() {
		t.Error("still in the fortress after leaving")
	}
	if _, err := os.Stat(dir); !errors.Is(err, os.ErrNotExist) {
		t.Errorf("leaving kept %s: %v", dir, err)
	}
}

func TestOutsideAFortressThereIsNothingToStepOutOfOrRejoin(t *testing.T) {
	d := &Door{Dir: filepath.Join(t.TempDir(), "fortress"), App: towertorch, Device: "Tower", Relay: "off"}
	if err := d.StepOut(); !errors.Is(err, ErrNotMember) {
		t.Errorf("step out = %v", err)
	}
	if err := d.Rejoin(); !errors.Is(err, ErrNotMember) {
		t.Errorf("rejoin = %v", err)
	}
}
