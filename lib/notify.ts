import { Notification } from '@/models/Notification';
import { AuditLog } from '@/models/AuditLog';
import { User } from '@/models/User';

type NotifType = 'BOOKING' | 'PAYMENT' | 'QUEUE' | 'CHARGER' | 'SYSTEM';

/** Notifications are generated only from real events (spec 17). Failures never break the main action. */
export async function notifyUser(userId: any, title: string, message: string, type: NotifType = 'SYSTEM') {
  try {
    await Notification.create({ userId, title, message, type });
  } catch (e) {
    console.error('notifyUser failed', e);
  }
}

export async function notifyAdmins(title: string, message: string, type: NotifType = 'SYSTEM') {
  try {
    const admins = await User.find({ role: 'ADMIN' }).select('_id').lean();
    if (admins.length) {
      await Notification.insertMany(admins.map((a) => ({ userId: a._id, title, message, type })));
    }
  } catch (e) {
    console.error('notifyAdmins failed', e);
  }
}

export async function audit(userId: any, action: string, details: string) {
  try {
    await AuditLog.create({ userId, action, details });
  } catch (e) {
    console.error('audit failed', e);
  }
}
