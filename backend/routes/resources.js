const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const Resource = require('../models/Resource');
const User = require('../models/User');
const { protect, optionalAuth } = require('../middleware/auth');
const upload = require('../middleware/upload');

// ─── GET /api/resources ────────────────────────────────────────────────────────
// Query params: search, subject, category, semester, sort, page, limit
router.get('/', optionalAuth, async (req, res) => {
  try {
    const {
      search,
      subject,
      category,
      semester,
      sort = 'newest',
      page = 1,
      limit = 12
    } = req.query;

    const filter = {};

    // Full-text search
    if (search) {
      filter.$text = { $search: search };
    }

    // Exact filters
    if (subject)  filter.subject  = new RegExp(subject, 'i');
    if (category) filter.category = category;
    if (semester) filter.semester = semester;

    // Sort options
    const sortMap = {
      newest:    { createdAt: -1 },
      oldest:    { createdAt:  1 },
      popular:   { downloads: -1 },
      mostviewed:{ views: -1 }
    };
    const sortObj = sortMap[sort] || sortMap.newest;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const total = await Resource.countDocuments(filter);

    const resources = await Resource.find(filter)
      .sort(sortObj)
      .skip(skip)
      .limit(parseInt(limit))
      .populate('uploadedBy', 'name university');

    res.json({
      success: true,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      resources
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─── GET /api/resources/subjects ──────────────────────────────────────────────
// Returns distinct subjects for filter dropdowns
router.get('/subjects', async (req, res) => {
  try {
    const subjects = await Resource.distinct('subject');
    res.json({ success: true, subjects: subjects.sort() });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─── GET /api/resources/:id ────────────────────────────────────────────────────
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const resource = await Resource.findById(req.params.id)
      .populate('uploadedBy', 'name university course');

    if (!resource) {
      return res.status(404).json({ success: false, message: 'Resource not found' });
    }

    // Increment view count
    resource.views += 1;
    await resource.save();

    res.json({ success: true, resource });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─── POST /api/resources ───────────────────────────────────────────────────────
router.post('/', protect, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload a file' });
    }

    const { title, description, subject, category, semester, tags } = req.body;

    if (!title || !subject || !category) {
      // Clean up uploaded file on validation error
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ success: false, message: 'Title, subject, and category are required' });
    }

    const tagsArray = tags
      ? tags.split(',').map(t => t.trim().toLowerCase()).filter(Boolean)
      : [];

    const fileUrl = `/uploads/${req.file.filename}`;

    const resource = await Resource.create({
      title,
      description,
      subject,
      category,
      semester: semester || 'Other',
      tags: tagsArray,
      fileUrl,
      fileName: req.file.originalname,
      fileSize: req.file.size,
      fileType: req.file.mimetype,
      uploadedBy: req.user._id
    });

    // Increment user upload count
    await User.findByIdAndUpdate(req.user._id, { $inc: { uploadCount: 1 } });

    const populated = await resource.populate('uploadedBy', 'name university');

    res.status(201).json({ success: true, resource: populated });
  } catch (err) {
    if (req.file) {
      try { fs.unlinkSync(req.file.path); } catch (_) {}
    }
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─── GET /api/resources/:id/download ──────────────────────────────────────────
router.get('/:id/download', async (req, res) => {
  try {
    const resource = await Resource.findById(req.params.id);
    if (!resource) {
      return res.status(404).json({ success: false, message: 'Resource not found' });
    }

    const filePath = path.join(__dirname, '..', resource.fileUrl);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ success: false, message: 'File not found on server' });
    }

    resource.downloads += 1;
    await resource.save();

    res.download(filePath, resource.fileName);
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─── DELETE /api/resources/:id ─────────────────────────────────────────────────
router.delete('/:id', protect, async (req, res) => {
  try {
    const resource = await Resource.findById(req.params.id);

    if (!resource) {
      return res.status(404).json({ success: false, message: 'Resource not found' });
    }

    // Only owner or admin can delete
    if (resource.uploadedBy.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this resource' });
    }

    // Delete physical file
    const filePath = path.join(__dirname, '..', resource.fileUrl);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

    await resource.deleteOne();
    await User.findByIdAndUpdate(resource.uploadedBy, { $inc: { uploadCount: -1 } });

    res.json({ success: true, message: 'Resource deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;