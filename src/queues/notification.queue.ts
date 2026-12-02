import { Queue } from "bullmq";
import { bullmqConnection } from "../config/bullmq-connection";
import { QUEUES } from "../constants/queue.constants";

export const notificationQueue = new Queue(QUEUES.NOTIFICATION, {
  connection: bullmqConnection,
  defaultJobOptions: {
    attempts: 3,
    removeOnComplete: 1000,
    removeOnFail: 5000,
    backoff: {
      type: "exponential",
      delay: 2000,
    },
  },
});