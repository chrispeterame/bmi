const isBrowser = typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';

let fs, path;
if (!isBrowser) {
  fs = require('fs');
  path = require('path');
}

const DATA_DIR = !isBrowser ? path.join(__dirname, 'data') : null;
const USER_INFO_FILE = !isBrowser ? path.join(DATA_DIR, 'user-info.json') : null;
const WEIGHT_RECORDS_FILE = !isBrowser ? path.join(DATA_DIR, 'weight-records.json') : null;

const STORAGE_KEYS = {
  USER_INFO: 'bmi_app_user_info',
  WEIGHT_RECORDS: 'bmi_app_weight_records'
};

function ensureDataDirExists() {
  if (!isBrowser && !fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function saveUserInfo(userInfo) {
  if (isBrowser) {
    localStorage.setItem(STORAGE_KEYS.USER_INFO, JSON.stringify(userInfo));
  } else {
    ensureDataDirExists();
    fs.writeFileSync(USER_INFO_FILE, JSON.stringify(userInfo, null, 2));
  }
}

function loadUserInfo() {
  if (isBrowser) {
    const data = localStorage.getItem(STORAGE_KEYS.USER_INFO);
    return data ? JSON.parse(data) : null;
  } else {
    if (fs.existsSync(USER_INFO_FILE)) {
      const data = fs.readFileSync(USER_INFO_FILE, 'utf8');
      return JSON.parse(data);
    }
    return null;
  }
}

function saveWeightRecords(records) {
  if (isBrowser) {
    localStorage.setItem(STORAGE_KEYS.WEIGHT_RECORDS, JSON.stringify(records));
  } else {
    ensureDataDirExists();
    fs.writeFileSync(WEIGHT_RECORDS_FILE, JSON.stringify(records, null, 2));
  }
}

function loadWeightRecords() {
  if (isBrowser) {
    const data = localStorage.getItem(STORAGE_KEYS.WEIGHT_RECORDS);
    return data ? JSON.parse(data) : [];
  } else {
    if (fs.existsSync(WEIGHT_RECORDS_FILE)) {
      const data = fs.readFileSync(WEIGHT_RECORDS_FILE, 'utf8');
      return JSON.parse(data);
    }
    return [];
  }
}

function addWeightRecord(date, weight) {
  const records = loadWeightRecords();
  const existingIndex = records.findIndex(r => r.date === date);
  
  if (existingIndex !== -1) {
    records[existingIndex].weight = weight;
  } else {
    records.push({ date, weight });
  }
  
  saveWeightRecords(records);
  return records;
}

function getWeightForToday() {
  const today = new Date().toISOString().split('T')[0];
  const records = loadWeightRecords();
  const todayRecord = records.find(r => r.date === today);
  return todayRecord ? todayRecord.weight : null;
}

function isFirstRun() {
  return loadUserInfo() === null;
}

function calculateBMI(weight, height) {
  if (weight <= 0 || height <= 0) {
    return null;
  }
  const heightInMeters = height / 100;
  const bmi = weight / (heightInMeters * heightInMeters);
  return parseFloat(bmi.toFixed(2));
}

function getBMICategory(bmi) {
  if (bmi < 18.5) {
    return '体重过轻';
  } else if (bmi < 24) {
    return '正常范围';
  } else if (bmi < 28) {
    return '体重过重';
  } else {
    return '肥胖';
  }
}

if (!isBrowser) {
  module.exports = {
    saveUserInfo,
    loadUserInfo,
    saveWeightRecords,
    loadWeightRecords,
    addWeightRecord,
    getWeightForToday,
    isFirstRun,
    calculateBMI,
    getBMICategory
  };
}
