const express = require('express');
const mongoose = require('mongoose');
const Employee = require('../models/Employee');
const authenticateToken = require('../middleware/auth');
const { imageUpload, removeUpload, hasValidImageSignature } = require('../middleware/upload');

const router = express.Router();
router.use(authenticateToken);
const fields = ['first_name', 'last_name', 'email', 'position', 'salary', 'date_of_joining', 'department'];
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const pictureUrl = (file) => file ? `/uploads/${file.filename}` : undefined;

function validId(req, res, next) {
  if (!mongoose.Types.ObjectId.isValid(req.params.eid)) return res.status(400).json({ status: false, message: 'Invalid employee ID.' });
  next();
}

function employeeData(body = {}) {
  const result = {};
  fields.forEach((field) => { if (body[field] !== undefined) result[field] = body[field]; });
  return result;
}

function uploadOne(req, res, next) {
  imageUpload.single('profile_picture')(req, res, (error) => {
    if (!error) return next();
    res.status(400).json({ status: false, message: error.message || 'Image upload failed.' });
  });
}

async function verifyPicture(req, res) {
  if (!req.file) return true;
  if (await hasValidImageSignature(req.file)) return true;
  removeUpload(req.file.filename);
  res.status(400).json({ status: false, message: 'The selected file is not a valid JPEG, PNG or WebP image.' });
  return false;
}

router.get('/employees', async (req, res, next) => {
  try {
    const employees = await Employee.find({ user: req.user.userId }).sort({ created_at: -1 });
    res.status(200).json(employees);
  } catch (error) { next(error); }
});

router.get('/employees/search', async (req, res, next) => {
  try {
    const { department, position } = req.query;
    if (department === undefined && position === undefined) return res.status(400).json({ status: false, message: 'Enter a department, a position, or both to search.' });
    const search = {};
    for (const [key, value] of [['department', department], ['position', position]]) {
      if (value !== undefined) {
        if (typeof value !== 'string' || !value.trim() || value.length > 80) return res.status(400).json({ status: false, message: `Search ${key} must be 1 to 80 characters.` });
        search[key] = { $regex: escapeRegex(value.trim()), $options: 'i' };
      }
    }
    const employees = await Employee.find({ user: req.user.userId, ...search }).sort({ created_at: -1 });
    res.status(200).json(employees);
  } catch (error) { next(error); }
});

router.post('/employees', uploadOne, async (req, res, next) => {
  try {
    if (!(await verifyPicture(req, res))) return;
    const data = employeeData(req.body);
    if (req.file) data.profile_picture = pictureUrl(req.file);
    const employee = await new Employee({ ...data, user: req.user.userId }).save();
    res.status(201).json({ status: true, message: 'Employee created successfully.', employee });
  } catch (error) {
    removeUpload(pictureUrl(req.file));
    if (error.name === 'ValidationError') {
  const firstError = Object.values(error.errors)[0];
  return res.status(400).json({
    status: false,
    message: firstError?.message || 'Please check the employee details.'
  });
}

if (error.name === 'CastError') {
  return res.status(400).json({
    status: false,
    message: 'One or more fields have an invalid value.'
  });
}

next(error);
  }
});

router.get('/employees/:eid', validId, async (req, res, next) => {
  try {
    const employee = await Employee.findOne({ _id: req.params.eid, user: req.user.userId });
    if (!employee) return res.status(404).json({ status: false, message: 'Employee not found.' });
    res.status(200).json(employee);
  } catch (error) { next(error); }
});

router.put('/employees/:eid', validId, uploadOne, async (req, res, next) => {
  try {
    if (!(await verifyPicture(req, res))) return;
    const employee = await Employee.findOne({ _id: req.params.eid, user: req.user.userId });
    if (!employee) {
      removeUpload(pictureUrl(req.file));
      return res.status(404).json({ status: false, message: 'Employee not found.' });
    }
    Object.assign(employee, employeeData(req.body));
    const oldPicture = employee.profile_picture;
    if (req.file) employee.profile_picture = pictureUrl(req.file);
    await employee.save();
    if (req.file) removeUpload(oldPicture);
    res.status(200).json({ status: true, message: 'Employee updated successfully.', employee });
  } catch (error) {
    removeUpload(pictureUrl(req.file));
    if (error.name === 'ValidationError') {
  const firstError = Object.values(error.errors)[0];
  return res.status(400).json({
    status: false,
    message: firstError?.message || 'Please check the employee details.'
  });
}

if (error.name === 'CastError') {
  return res.status(400).json({
    status: false,
    message: 'One or more fields have an invalid value.'
  });
}

next(error);
  }
});

router.delete('/employees', async (req, res, next) => {
  try {
    const { eid } = req.query;
    if (typeof eid !== 'string' || !mongoose.Types.ObjectId.isValid(eid)) return res.status(400).json({ status: false, message: 'A valid eid query parameter is required.' });
    const employee = await Employee.findOneAndDelete({ _id: eid, user: req.user.userId });
    if (!employee) return res.status(404).json({ status: false, message: 'Employee not found.' });
    removeUpload(employee.profile_picture);
    res.status(204).send();
  } catch (error) { next(error); }
});

module.exports = router;
