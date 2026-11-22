import Notification from "../models/Notification.js";
import type { NotificationDocument } from "../models/Notification.js";
import type { UserDocument } from "../models/User.js";

export function publishNotification(
  notification: Pick<NotificationDocument, "title" | "body" | "kind" | "target">,
  user: UserDocument
): Promise<NotificationDocument> {
  return Notification.create({
    title: notification.title,
    body: notification.body,
    kind: notification.kind,
    target: notification.target,
    createdBy: user._id
  });
}
