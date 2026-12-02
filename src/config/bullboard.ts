import { createBullBoard } from "@bull-board/api";
import { BullMQAdapter } from "@bull-board/api/bullMQAdapter";
import { ExpressAdapter } from "@bull-board/express";
import { otpQueue } from "../queues/otp.queue";
import { notificationQueue } from "../queues/notification.queue";

const serverAdapter = new ExpressAdapter();
serverAdapter.setBasePath("/admin/queues");

createBullBoard({
  queues: [new BullMQAdapter(otpQueue), new BullMQAdapter(notificationQueue)],
  serverAdapter,
});

export { serverAdapter };
