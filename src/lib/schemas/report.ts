import { z } from "zod";
import { uuid, ymd } from "./common";
export const createReportBody = z.object({
  officerId: uuid, activityId: uuid, reportDate: ymd,
  purposeId: z.string().uuid("Pilih tujuan kegiatan"),
});
export const checkDuplicateQuery = z.object({ officerId: uuid, date: ymd });
export type CreateReportBody = z.infer<typeof createReportBody>;
