import { Task } from '../models/Task.js';

const allowedStatuses = ['todo', 'in-progress', 'done'];
const allowedPriorities = ['low', 'medium', 'high'];
const allowedSortFields = new Set(['createdAt', 'updatedAt', 'dueDate', 'priority']);
const priorityRank = {
  high: 0,
  medium: 1,
  low: 2,
};

function buildSortObject(sortBy) {
  if (!allowedSortFields.has(sortBy)) {
    return { updatedAt: -1 };
  }

  return { [sortBy]: -1 };
}

function validateTaskInput(payload, { partial = false } = {}) {
  const errors = [];
  const now = Date.now();

  if (!partial || Object.prototype.hasOwnProperty.call(payload, 'title')) {
    if (typeof payload.title !== 'string' || payload.title.trim().length < 3) {
      errors.push('Title must be at least 3 characters long.');
    }
  }

  if (Object.prototype.hasOwnProperty.call(payload, 'status') && !allowedStatuses.includes(payload.status)) {
    errors.push('Status must be todo, in-progress, or done.');
  }

  if (Object.prototype.hasOwnProperty.call(payload, 'priority') && !allowedPriorities.includes(payload.priority)) {
    errors.push('Priority must be low, medium, or high.');
  }

  if (Object.prototype.hasOwnProperty.call(payload, 'dueDate') && payload.dueDate) {
    const parsedDate = new Date(payload.dueDate);
    if (Number.isNaN(parsedDate.getTime())) {
      errors.push('Due date must be a valid date.');
    } else if (parsedDate.getTime() < now) {
      errors.push('Due date and time cannot be in the past.');
    }
  }

  return errors;
}

export async function listTasks(request, response, next) {
  try {
    const { status, sortBy = 'updatedAt' } = request.query;
    const query = {};

    if (status && status !== 'all') {
      query.status = status;
    }

    let tasks = await Task.find(query).sort(buildSortObject(sortBy));

    if (sortBy === 'priority') {
      tasks = tasks.sort((left, right) => {
        const leftRank = priorityRank[left.priority] ?? Number.MAX_SAFE_INTEGER;
        const rightRank = priorityRank[right.priority] ?? Number.MAX_SAFE_INTEGER;

        return leftRank - rightRank || right.updatedAt - left.updatedAt;
      });
    }

    // Add an `overdue` flag to each task in the response when dueDate is past and task not completed
    const now = Date.now();
    const tasksWithFlags = tasks.map((t) => {
      const obj = t.toObject ? t.toObject() : { ...t };
      obj.overdue = false;
      if (obj.dueDate && obj.status !== 'done') {
        const due = new Date(obj.dueDate).getTime();
        if (!Number.isNaN(due) && due < now) {
          obj.overdue = true;
        }
      }
      return obj;
    });

    response.json({ tasks: tasksWithFlags });
  } catch (error) {
    next(error);
  }
}

export async function createTask(request, response, next) {
  try {
    const errors = validateTaskInput(request.body);
    if (errors.length > 0) {
      return response.status(400).json({ message: errors[0] });
    }

    const createdTask = await Task.create({
      title: request.body.title.trim(),
      description: (request.body.description || '').trim(),
      status: request.body.status || 'todo',
      priority: request.body.priority || 'medium',
      dueDate: request.body.dueDate || null,
    });

    response.status(201).json({ task: createdTask });
  } catch (error) {
    next(error);
  }
}

export async function updateTask(request, response, next) {
  try {
    const errors = validateTaskInput(request.body, { partial: true });
    if (errors.length > 0) {
      return response.status(400).json({ message: errors[0] });
    }

    const updatedTask = await Task.findByIdAndUpdate(
      request.params.id,
      {
        ...(request.body.title !== undefined ? { title: request.body.title.trim() } : {}),
        ...(request.body.description !== undefined ? { description: (request.body.description || '').trim() } : {}),
        ...(request.body.status !== undefined ? { status: request.body.status } : {}),
        ...(request.body.priority !== undefined ? { priority: request.body.priority } : {}),
        ...(request.body.dueDate !== undefined ? { dueDate: request.body.dueDate || null } : {}),
      },
      { new: true, runValidators: true },
    );

    if (!updatedTask) {
      return response.status(404).json({ message: 'Task not found' });
    }

    response.json({ task: updatedTask });
  } catch (error) {
    next(error);
  }
}

export async function completeTask(request, response, next) {
  try {
    const completedTask = await Task.findByIdAndUpdate(
      request.params.id,
      {
        status: 'done',
      },
      { new: true, runValidators: true },
    );

    if (!completedTask) {
      return response.status(404).json({ message: 'Task not found' });
    }

    response.json({ task: completedTask });
  } catch (error) {
    next(error);
  }
}

export async function deleteTask(request, response, next) {
  try {
    const deletedTask = await Task.findByIdAndDelete(request.params.id);

    if (!deletedTask) {
      return response.status(404).json({ message: 'Task not found' });
    }

    response.json({ message: 'Task deleted successfully' });
  } catch (error) {
    next(error);
  }
}
