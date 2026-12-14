// Closed-loop HTTP/1.1 client. Each worker has its own persistent connection.
package main

import (
	"bufio"
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"math"
	"net/http"
	"os"
	"sort"
	"strconv"
	"strings"
	"sync"
	"time"
)

type Result struct {
	Success, Errors, Rejected    int
	P50, P95, P99, Rate, Seconds float64
	Missed                       int
}
type worker struct {
	times                    []float64
	failed, rejected, missed int
}

func main() {
	url, kind := os.Args[1], os.Args[2]
	count, _ := strconv.Atoi(os.Args[3])
	duration, _ := time.ParseDuration(os.Args[4])
	out := make([]worker, count)
	file := bytes.Repeat([]byte{'x'}, 16384)
	payload := []byte(`{"text":"` + strings.Repeat("z", 4085) + `"}`)
	var ready, done sync.WaitGroup
	ready.Add(count)
	done.Add(count)
	begin := make(chan struct{})
	var start, stop time.Time
	for i := range out {
		go func(w *worker) {
			defer done.Done()
			client := http.Client{Transport: &http.Transport{DisableCompression: true}, Timeout: 10 * time.Second}
			defer client.CloseIdleConnections()
			if kind == "SSE" {
				resp, err := client.Get(url + "/events")
				if err != nil || resp.StatusCode != 200 {
					panic("SSE subscription failed")
				}
				defer resp.Body.Close()
				lines := bufio.NewScanner(resp.Body)
				ready.Done()
				<-begin
				var prev int64
				for lines.Scan() {
					line := lines.Text()
					if !strings.HasPrefix(line, "data:") {
						continue
					}
					received := time.Now()
					if received.After(stop) {
						return
					}
					var ev [2]int64
					if json.Unmarshal([]byte(line[5:]), &ev) != nil {
						w.failed++
						continue
					}
					if ev[1] < start.UnixMicro() {
						continue
					}
					if prev != 0 {
						w.missed += int(ev[0] - prev - 1)
					}
					prev = ev[0]
					w.times = append(w.times, float64(received.UnixMicro()-ev[1]))
				}
				w.failed++
				return
			}
			for j := 0; ; j++ {
				if j == 20 {
					ready.Done()
					<-begin
				}
				if j >= 20 && time.Now().After(stop) {
					return
				}
				id := "article-" + strconv.Itoa(j%100)
				path := "/item/" + id
				method := "GET"
				var body io.Reader
				expected := []byte(`{"id":"` + id + `"}`)
				switch kind {
				case "POST":
					method = "POST"
					body = bytes.NewReader(payload)
					expected = payload
				case "SSR":
					path = "/page/" + id
					expected = []byte(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Item</title></head><body><h1>` + id + `</h1></body></html>`)
				case "Static":
					path = "/file.txt"
					expected = file
				}
				request, _ := http.NewRequest(method, url+path, body)
				if method == "POST" {
					request.Header.Set("Content-Type", "application/json")
				}
				at := time.Now()
				response, err := client.Do(request)
				if err != nil {
					if j >= 20 {
						w.failed++
					}
					continue
				}
				data, err := io.ReadAll(response.Body)
				response.Body.Close()
				us := float64(time.Since(at).Nanoseconds()) / 1000
				if j < 20 {
					continue
				}
				if response.StatusCode == 503 {
					w.rejected++
					continue
				}
				if err != nil || response.StatusCode != 200 || !bytes.Equal(data, expected) {
					w.failed++
					continue
				}
				w.times = append(w.times, us)
			}
		}(&out[i])
	}
	ready.Wait()
	start = time.Now()
	stop = start.Add(duration)
	close(begin)
	done.Wait()
	seconds := time.Since(start).Seconds()
	if kind == "SSE" {
		seconds = duration.Seconds()
	}
	r := Result{Seconds: seconds}
	samples := []float64{}
	for _, w := range out {
		samples = append(samples, w.times...)
		r.Errors += w.failed
		r.Rejected += w.rejected
		r.Missed += w.missed
	}
	if len(samples) == 0 {
		panic(fmt.Sprintf("no successful samples %v", r))
	}
	sort.Float64s(samples)
	p := func(q float64) float64 { return samples[int(math.Ceil(q*float64(len(samples))))-1] }
	r.P50 = p(.5)
	r.P95 = p(.95)
	r.P99 = p(.99)
	r.Success = len(samples)
	r.Rate = float64(r.Success) / seconds
	json.NewEncoder(os.Stdout).Encode(r)
}
