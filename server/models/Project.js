import mongoose from 'mongoose';

const projectSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    deadline: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: ['planning', 'in_progress', 'completed'],
      default: 'planning',
    },
    history: [
      {
        entityType: {
          type: String,
          enum: ['project', 'task'],
          required: true,
        },
        entityId: {
          type: mongoose.Schema.Types.ObjectId,
          required: true,
        },
        entityName: {
          type: String,
          required: true,
        },
        fromStatus: {
          type: String,
          required: true,
        },
        toStatus: {
          type: String,
          required: true,
        },
        actor: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
          required: true,
        },
        createdAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    members: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

const Project = mongoose.model('Project', projectSchema);

export default Project;
