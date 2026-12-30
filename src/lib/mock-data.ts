import type { RecordingsApiResponse } from "@/types/recordings";

/**
 * Realistic sample payload matching the exact FastAPI `GET /recordings` schema.
 * Used only when CLASSROOM_USE_MOCK_DATA=true or when mock fallback is explicitly enabled.
 */
export const MOCK_RECORDINGS_RESPONSE: RecordingsApiResponse = {
  count: 8,
  recordings: [
    {
      date: "2026-12-25",
      filename: "13-22-56.aac",
      size_bytes: 190864,
    },
    {
      date: "2026-12-25",
      filename: "10-15-08.aac",
      size_bytes: 14829120,
    },
    {
      date: "2026-12-24",
      filename: "14-05-33.aac",
      size_bytes: 21405696,
    },
    {
      date: "2026-12-24",
      filename: "09-30-12.aac",
      size_bytes: 18944000,
    },
    {
      date: "2026-12-23",
      filename: "11-00-04.aac",
      size_bytes: 16210944,
    },
    {
      date: "2026-12-22",
      filename: "15-12-47.aac",
      size_bytes: 24576000,
    },
    {
      date: "2026-12-22",
      filename: "08-45-19.aac",
      size_bytes: 13205504,
    },
    {
      date: "2026-12-20",
      filename: "13-10-00.aac",
      size_bytes: 17563648,
    },
  ],
};
