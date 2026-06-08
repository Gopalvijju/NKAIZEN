const mongoose = require('mongoose');

const issueSchema = new mongoose.Schema({
  orgId: { type: String, required: true, index: true },
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  sprintId: { type: mongoose.Schema.Types.ObjectId, ref: 'Sprint' },
  title: { type: String, required: true },
  description: String,
  type: { type: String, enum: ['bug', 'task', 'story', 'epic'], default: 'task' },
  status: { type: String, enum: ['backlog', 'todo', 'in_progress', 'testing', 'done', 'closed'], default: 'todo' },
  priority: { type: String, enum: ['low', 'medium', 'high', 'critical'], default: 'medium' },
  reporterId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' },
  assigneeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' },
  dueDate: Date,
  labels: [String],
  attachments: [String]
}, {
  timestamps: true
});

module.exports = mongoose.model('Issue', issueSchema);
