/**
 * k6 load script for MoonStudio.
 *
 * Mock provider mode: the app is configured without an AI provider API key, so
 * /api/generate resolves through the clearly-labeled sample-content path and no
 * real AI provider is charged. This script intentionally targets that path.
 */

import http from "k6/http";
import { check } from "k6";

export const options = {
  stages: [
    { duration: "10s", target: 5 },
    { duration: "10s", target: 0 },
  ],
  thresholds: {
    http_req_failed: ["rate<0.01"],
  },
};

const BASE_URL = __ENV.BASE_URL || "http://localhost:3000";

export default function loadTest() {
  const payload = JSON.stringify({
    input: {
      projectName: "Load Probe",
      topic: "A short creative brief used for load testing the generation endpoint",
      contentType: "song",
      genre: "Ambient",
      mood: "Calm",
      targetAudience: "listeners",
      language: "English",
      creativeTone: "Cinematic",
      keywords: "loadtest",
    },
  });

  const res = http.post(`${BASE_URL}/api/generate`, payload, {
    headers: { "Content-Type": "application/json" },
  });

  check(res, {
    "status is 200": (r) => r.status === 200,
  });
}
