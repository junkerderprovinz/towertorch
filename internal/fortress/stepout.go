package fortress

import (
	"errors"
	"io/fs"

	kitfortress "github.com/junkerderprovinz/parleyport/kit/fortress"
)

// StepOut takes TowerTorch out of its fortress until it rejoins. The others
// stop listing it but keep its place, so Rejoin brings it back without the
// phrase, and the membership in Dir stays for that.
func (d *Door) StepOut() error {
	d.mu.Lock()
	defer d.mu.Unlock()
	if d.m == nil {
		return ErrNotMember
	}
	device := d.m.Device
	if err := d.m.Fortress.StepOut(); err != nil {
		return err
	}
	err := d.m.Close()
	d.set(nil)
	d.out = device
	return err
}

// Rejoin takes TowerTorch back into the fortress it stepped out of.
func (d *Door) Rejoin() error {
	d.mu.Lock()
	defer d.mu.Unlock()
	return d.rejoin()
}

func (d *Door) rejoin() error {
	if d.out == "" {
		return ErrNotMember
	}
	cfg, err := kitfortress.Load(d.Dir)
	if err != nil {
		return err
	}
	if cfg.LAN != nil {
		_ = cfg.LAN.Close()
	}
	if err := kitfortress.Rejoin(cfg.Store); err != nil {
		return err
	}
	d.out = ""
	m, err := d.join()
	d.set(m)
	return err
}

// SteppedOut says TowerTorch stepped out of its fortress and has not
// rejoined.
func (d *Door) SteppedOut() bool {
	d.mu.Lock()
	defer d.mu.Unlock()
	return d.out != ""
}

// steppedOut reports the device name TowerTorch joined the fortress in dir
// with, when it stepped out of it.
func steppedOut(dir string) (string, bool, error) {
	if dir == "" {
		return "", false, nil
	}
	cfg, err := kitfortress.Load(dir)
	if errors.Is(err, fs.ErrNotExist) {
		return "", false, nil
	}
	if err != nil {
		return "", false, err
	}
	if cfg.LAN != nil {
		_ = cfg.LAN.Close()
	}
	out, err := kitfortress.SteppedOut(cfg.Store)
	if err != nil || !out {
		return "", false, err
	}
	return cfg.Self.Name, true, nil
}
