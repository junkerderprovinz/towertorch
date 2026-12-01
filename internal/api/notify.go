package api

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"

	"github.com/junkerderprovinz/parleyport/kit/notify"
)

// Channels keeps the notification channels the settings card edits and sends
// a test to one of them.
type Channels interface {
	LoadChannels() ([]notify.Channel, error)
	SaveChannels([]notify.Channel) error
	Test(ctx context.Context, ch notify.Channel) notify.Result
}

// notifyConfig is what the card loads and saves, in the kit's notify format.
type notifyConfig struct {
	Channels []notify.Channel `json:"channels"`
}

// notifyAnswer is how a save or a test came back. Problems are the kit's
// reasons a channel cannot be used, by the index it was sent at, and Code
// the kit's word for a test that did not get through.
type notifyAnswer struct {
	OK       bool            `json:"ok"`
	Problems notify.Problems `json:"problems,omitempty"`
	Code     string          `json:"code,omitempty"`
}

// handleGetNotify answers the channels with every secret masked, so no token
// or password reaches the browser.
func (s *Server) handleGetNotify(w http.ResponseWriter, _ *http.Request) {
	channels, err := s.Channels.LoadChannels()
	if err != nil {
		writeErr(w, http.StatusInternalServerError, err)
		return
	}
	writeJSON(w, http.StatusOK, notifyConfig{Channels: masked(channels)})
}

// handlePutNotify replaces the channels with the ones the card sends. A masked
// secret comes back from the stored channel it was masked in, as long as that
// channel still sends to the same place. Channels the kit cannot use save
// nothing and come back with its problems, which the card shows under their
// rows.
func (s *Server) handlePutNotify(w http.ResponseWriter, r *http.Request) {
	var in notifyConfig
	if err := json.NewDecoder(r.Body).Decode(&in); err != nil {
		writeErr(w, http.StatusBadRequest, err)
		return
	}
	stored, err := s.Channels.LoadChannels()
	if err != nil {
		writeErr(w, http.StatusInternalServerError, err)
		return
	}
	next := notify.Merge(in.Channels, stored)
	var problems notify.Problems
	if err := notify.Validate(next); errors.As(err, &problems) {
		writeJSON(w, http.StatusOK, notifyAnswer{Problems: problems})
		return
	}
	if err := s.Channels.SaveChannels(next); err != nil {
		writeErr(w, http.StatusInternalServerError, err)
		return
	}
	writeJSON(w, http.StatusOK, notifyAnswer{OK: true})
}

// handleTestNotify sends a test to the channel the card sends, saved or not,
// with the stored secrets of the channel it was masked from.
func (s *Server) handleTestNotify(w http.ResponseWriter, r *http.Request) {
	var ch notify.Channel
	if err := json.NewDecoder(r.Body).Decode(&ch); err != nil {
		writeErr(w, http.StatusBadRequest, err)
		return
	}
	stored, err := s.Channels.LoadChannels()
	if err != nil {
		writeErr(w, http.StatusInternalServerError, err)
		return
	}
	res := s.Channels.Test(r.Context(), notify.Merge([]notify.Channel{ch}, stored)[0])
	writeJSON(w, http.StatusOK, notifyAnswer{OK: res.OK(), Code: res.Code})
}

func masked(channels []notify.Channel) []notify.Channel {
	out := notify.Redacted(channels)
	if out == nil {
		out = []notify.Channel{}
	}
	return out
}
