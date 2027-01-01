import mongoose, { Document, Model, Schema, Types } from 'mongoose';

export type AttendanceStatus = 'OPEN' | 'CLOSED';

export interface IAttendanceSession extends Document {
  _id: Types.ObjectId;
  employee: Types.ObjectId;
  workDate: string; // YYYY-MM-DD in server APP_TIMEZONE
  checkInAt: Date;
  checkOutAt: Date | null;
  durationSeconds: number;
  status: AttendanceStatus;
  createdAt: Date;
  updatedAt: Date;
}

const attendanceSessionSchema = new Schema<IAttendanceSession>(
  {
    employee: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    workDate: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
      index: true,
    },
    checkInAt: {
      type: Date,
      required: true,
    },
    checkOutAt: {
      type: Date,
      default: null,
    },
    durationSeconds: {
      type: Number,
      default: 0,
      min: 0,
    },
    status: {
      type: String,
      enum: ['OPEN', 'CLOSED'],
      default: 'OPEN',
      required: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Fast lookup for employee history & monthly admin reports
attendanceSessionSchema.index({ employee: 1, workDate: -1, checkInAt: 1 });

// Database-level guard: an employee can only have one OPEN check-in session at a time
attendanceSessionSchema.index(
  { employee: 1 },
  {
    unique: true,
    partialFilterExpression: { status: 'OPEN' },
  }
);

export const AttendanceSession: Model<IAttendanceSession> =
  mongoose.models.AttendanceSession ||
  mongoose.model<IAttendanceSession>('AttendanceSession', attendanceSessionSchema);
