const isBrowser = typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';

let ipcRenderer, Chart, dataStore;

if (!isBrowser) {
  ipcRenderer = require('electron').ipcRenderer;
  Chart = require('chart.js');
  dataStore = require('./data-store');
} else {
  if (typeof window.Chart !== 'undefined') {
    Chart = window.Chart;
  }
  
  dataStore = {
    saveUserInfo: function(userInfo) {
      localStorage.setItem('bmi_app_user_info', JSON.stringify(userInfo));
    },
    loadUserInfo: function() {
      const data = localStorage.getItem('bmi_app_user_info');
      return data ? JSON.parse(data) : null;
    },
    saveWeightRecords: function(records) {
      localStorage.setItem('bmi_app_weight_records', JSON.stringify(records));
    },
    loadWeightRecords: function() {
      const data = localStorage.getItem('bmi_app_weight_records');
      return data ? JSON.parse(data) : [];
    },
    addWeightRecord: function(date, weight) {
      const records = this.loadWeightRecords();
      const existingIndex = records.findIndex(r => r.date === date);
      
      if (existingIndex !== -1) {
        records[existingIndex].weight = weight;
      } else {
        records.push({ date, weight });
      }
      
      this.saveWeightRecords(records);
      return records;
    },
    getWeightForToday: function() {
      const today = new Date().toISOString().split('T')[0];
      const records = this.loadWeightRecords();
      const todayRecord = records.find(r => r.date === today);
      return todayRecord ? todayRecord.weight : null;
    },
    saveExerciseRecords: function(records) {
      localStorage.setItem('bmi_app_exercise_records', JSON.stringify(records));
    },
    loadExerciseRecords: function() {
      const data = localStorage.getItem('bmi_app_exercise_records');
      return data ? JSON.parse(data) : [];
    },
    addExerciseRecord: function(date, calories = null, duration = null) {
      const records = this.loadExerciseRecords();
      const existingIndex = records.findIndex(r => r.date === date);
      
      if (existingIndex !== -1) {
        if (calories !== null) records[existingIndex].calories = calories;
        if (duration !== null) records[existingIndex].duration = duration;
      } else {
        const newRecord = { date };
        if (calories !== null) newRecord.calories = calories;
        if (duration !== null) newRecord.duration = duration;
        records.push(newRecord);
      }
      
      this.saveExerciseRecords(records);
      return records;
    },
    getExerciseForToday: function() {
      const today = new Date().toISOString().split('T')[0];
      const records = this.loadExerciseRecords();
      const todayRecord = records.find(r => r.date === today);
      return todayRecord ? todayRecord : null;
    },
    isFirstRun: function() {
      return this.loadUserInfo() === null;
    },
    calculateBMI: function(weight, height) {
      if (weight <= 0 || height <= 0) {
        return null;
      }
      const heightInMeters = height / 100;
      const bmi = weight / (heightInMeters * heightInMeters);
      return parseFloat(bmi.toFixed(2));
    },
    getBMICategory: function(bmi) {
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
  };
}

let weightChart = null;

document.addEventListener('DOMContentLoaded', () => {
  if (isBrowser && typeof Chart === 'undefined') {
    loadChartJS();
  } else {
    initializeApp();
    setupEventListeners();
  }
});

function loadChartJS() {
  const script = document.createElement('script');
  script.src = 'https://cdn.jsdelivr.net/npm/chart.js';
  script.onload = function() {
    Chart = window.Chart;
    initializeApp();
    setupEventListeners();
  };
  script.onerror = function() {
    alert('无法加载 Chart.js 库，图表功能可能无法正常使用。');
    initializeApp();
    setupEventListeners();
  };
  document.head.appendChild(script);
}

function initializeApp() {
  if (dataStore.isFirstRun()) {
    showSetupSection();
  } else {
    showMainSection();
    loadAndDisplayData();
  }
}

function setupEventListeners() {
  const saveUserInfoBtn = document.getElementById('save-user-info');
  if (saveUserInfoBtn) {
    saveUserInfoBtn.addEventListener('click', handleSaveUserInfo);
  }

  const recordWeightBtn = document.getElementById('record-weight');
  if (recordWeightBtn) {
    recordWeightBtn.addEventListener('click', handleRecordWeight);
  }

  const todayWeightInput = document.getElementById('today-weight');
  if (todayWeightInput) {
    todayWeightInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        handleRecordWeight();
      }
    });
  }

  const recordExerciseBtn = document.getElementById('record-exercise');
  if (recordExerciseBtn) {
    recordExerciseBtn.addEventListener('click', handleRecordExercise);
  }

  const tabs = document.querySelectorAll('.tab');
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      switchTab(tab.dataset.tab);
    });
  });
}

function showSetupSection() {
  const setupSection = document.getElementById('setup-section');
  const mainSection = document.getElementById('main-section');
  
  if (setupSection) setupSection.classList.remove('hidden');
  if (mainSection) mainSection.classList.add('hidden');
}

function showMainSection() {
  const setupSection = document.getElementById('setup-section');
  const mainSection = document.getElementById('main-section');
  
  if (setupSection) setupSection.classList.add('hidden');
  if (mainSection) mainSection.classList.remove('hidden');
}

function handleSaveUserInfo() {
  const gender = document.getElementById('gender').value;
  const age = parseInt(document.getElementById('age').value);
  const height = parseFloat(document.getElementById('height').value);
  const initialWeight = parseFloat(document.getElementById('initial-weight').value);

  if (!gender || !age || !height || !initialWeight) {
    alert('请填写所有信息！');
    return;
  }

  if (age < 1 || age > 150) {
    alert('年龄必须在 1-150 岁之间！');
    return;
  }

  if (height < 50 || height > 250) {
    alert('身高必须在 50-250 厘米之间！');
    return;
  }

  if (initialWeight < 20 || initialWeight > 300) {
    alert('体重必须在 20-300 公斤之间！');
    return;
  }

  const userInfo = {
    gender,
    age,
    height,
    initialWeight
  };

  dataStore.saveUserInfo(userInfo);

  const today = new Date().toISOString().split('T')[0];
  dataStore.addWeightRecord(today, initialWeight);

  showMainSection();
  loadAndDisplayData();
}

function handleRecordWeight() {
  const today = new Date().toISOString().split('T')[0];
  
  const todayWeight = dataStore.getWeightForToday();
  if (todayWeight) {
    alert('今天已经记录过体重了！每天只能记录一次。');
    return;
  }

  const todayWeightInput = document.getElementById('today-weight');
  const weight = parseFloat(todayWeightInput.value);

  if (!weight || weight < 20 || weight > 300) {
    alert('请输入有效的体重值（20-300 公斤）！');
    return;
  }

  dataStore.addWeightRecord(today, weight);

  showSuccessMessage();
  updateBMI(weight);
  updateRecordsList();
  updateChart();
  updateWeightRecordStatus();

  todayWeightInput.value = '';
}

function showSuccessMessage() {
  const successMessage = document.getElementById('success-message');
  if (successMessage) {
    successMessage.classList.remove('hidden');
    setTimeout(() => {
      successMessage.classList.add('hidden');
    }, 3000);
  }
}

function showExerciseSuccessMessage() {
  const exerciseSuccessMessage = document.getElementById('exercise-success-message');
  if (exerciseSuccessMessage) {
    exerciseSuccessMessage.classList.remove('hidden');
    setTimeout(() => {
      exerciseSuccessMessage.classList.add('hidden');
    }, 3000);
  }
}

function handleRecordExercise() {
  const today = new Date().toISOString().split('T')[0];
  
  const caloriesInput = document.getElementById('today-calories');
  const durationInput = document.getElementById('today-duration');
  
  const calories = caloriesInput ? parseFloat(caloriesInput.value) : null;
  const duration = durationInput ? parseFloat(durationInput.value) : null;
  
  if ((calories !== null && (calories < 0 || calories > 10000)) || 
      (duration !== null && (duration < 0 || duration > 1440))) {
    alert('请输入有效的运动数据！（卡路里：0-10000，时长：0-1440分钟）');
    return;
  }
  
  if (calories === null && duration === null) {
    alert('请至少输入一项运动数据！');
    return;
  }
  
  dataStore.addExerciseRecord(today, calories, duration);
  
  showExerciseSuccessMessage();
  updateExerciseRecordStatus();
  
  if (caloriesInput) caloriesInput.value = '';
  if (durationInput) durationInput.value = '';
}

function loadAndDisplayData() {
  displayUserInfo();
  const todayWeight = dataStore.getWeightForToday();
  if (todayWeight) {
    updateBMI(todayWeight);
  }
  updateRecordsList();
  initializeChart();
  updateWeightRecordStatus();
  updateExerciseRecordStatus();
}

function updateExerciseRecordStatus() {
  const todayExercise = dataStore.getExerciseForToday();
  const exerciseInputArea = document.getElementById('exercise-input-area');
  const exerciseRecordedMessage = document.getElementById('exercise-recorded-message');
  const todayRecordedCalories = document.getElementById('today-recorded-calories');
  const todayRecordedDuration = document.getElementById('today-recorded-duration');
  const caloriesInput = document.getElementById('today-calories');
  const durationInput = document.getElementById('today-duration');
  const recordExerciseBtn = document.getElementById('record-exercise');

  if (todayExercise && (todayExercise.calories !== undefined || todayExercise.duration !== undefined)) {
    if (exerciseInputArea) {
      exerciseInputArea.classList.add('hidden');
    }
    if (exerciseRecordedMessage) {
      exerciseRecordedMessage.classList.remove('hidden');
    }
    if (todayRecordedCalories && todayExercise.calories !== undefined) {
      todayRecordedCalories.textContent = todayExercise.calories;
    } else if (todayRecordedCalories) {
      todayRecordedCalories.textContent = '-';
    }
    if (todayRecordedDuration && todayExercise.duration !== undefined) {
      todayRecordedDuration.textContent = todayExercise.duration;
    } else if (todayRecordedDuration) {
      todayRecordedDuration.textContent = '-';
    }
    if (caloriesInput) {
      caloriesInput.disabled = true;
    }
    if (durationInput) {
      durationInput.disabled = true;
    }
    if (recordExerciseBtn) {
      recordExerciseBtn.disabled = true;
    }
  } else {
    if (exerciseInputArea) {
      exerciseInputArea.classList.remove('hidden');
    }
    if (exerciseRecordedMessage) {
      exerciseRecordedMessage.classList.add('hidden');
    }
    if (caloriesInput) {
      caloriesInput.disabled = false;
      caloriesInput.value = '';
    }
    if (durationInput) {
      durationInput.disabled = false;
      durationInput.value = '';
    }
    if (recordExerciseBtn) {
      recordExerciseBtn.disabled = false;
    }
  }
}

function updateWeightRecordStatus() {
  const todayWeight = dataStore.getWeightForToday();
  const weightInputArea = document.getElementById('weight-input-area');
  const recordedMessage = document.getElementById('recorded-message');
  const todayRecordedWeight = document.getElementById('today-recorded-weight');
  const todayWeightInput = document.getElementById('today-weight');
  const recordWeightBtn = document.getElementById('record-weight');

  if (todayWeight) {
    if (weightInputArea) {
      weightInputArea.classList.add('hidden');
    }
    if (recordedMessage) {
      recordedMessage.classList.remove('hidden');
    }
    if (todayRecordedWeight) {
      todayRecordedWeight.textContent = todayWeight;
    }
    if (todayWeightInput) {
      todayWeightInput.disabled = true;
    }
    if (recordWeightBtn) {
      recordWeightBtn.disabled = true;
    }
  } else {
    if (weightInputArea) {
      weightInputArea.classList.remove('hidden');
    }
    if (recordedMessage) {
      recordedMessage.classList.add('hidden');
    }
    if (todayWeightInput) {
      todayWeightInput.disabled = false;
      todayWeightInput.value = '';
    }
    if (recordWeightBtn) {
      recordWeightBtn.disabled = false;
    }
  }
}

function displayUserInfo() {
  const userInfo = dataStore.loadUserInfo();
  if (!userInfo) return;

  const displayGender = document.getElementById('display-gender');
  const displayAge = document.getElementById('display-age');
  const displayHeight = document.getElementById('display-height');

  if (displayGender) {
    displayGender.textContent = userInfo.gender === 'male' ? '男' : '女';
  }
  if (displayAge) {
    displayAge.textContent = `${userInfo.age} 岁`;
  }
  if (displayHeight) {
    displayHeight.textContent = `${userInfo.height} cm`;
  }
}

function updateBMI(weight) {
  const userInfo = dataStore.loadUserInfo();
  if (!userInfo) return;

  const bmi = dataStore.calculateBMI(weight, userInfo.height);
  if (!bmi) return;

  const bmiDisplay = document.getElementById('bmi-display');
  const bmiValue = document.getElementById('bmi-value');
  const bmiCategory = document.getElementById('bmi-category');

  if (bmiValue) {
    bmiValue.textContent = `今日BMI为 ${bmi}`;
  }
  if (bmiCategory) {
    const category = dataStore.getBMICategory(bmi);
    bmiCategory.textContent = category;
  }
  if (bmiDisplay) {
    bmiDisplay.classList.remove('hidden');
  }
}

function updateRecordsList() {
  const records = dataStore.loadWeightRecords();
  const recordsList = document.getElementById('records-list');
  
  if (!recordsList) return;

  if (records.length === 0) {
    recordsList.innerHTML = '<p style="color: #666; text-align: center; padding: 20px;">暂无记录</p>';
    return;
  }

  const sortedRecords = [...records].sort((a, b) => new Date(b.date) - new Date(a.date));

  let html = '';
  sortedRecords.forEach(record => {
    const formattedDate = formatDate(record.date);
    html += `
      <div class="record-item">
        <span class="record-date">${formattedDate}</span>
        <span class="record-weight">${record.weight} kg</span>
      </div>
    `;
  });

  recordsList.innerHTML = html;
}

function formatDate(dateStr) {
  const date = new Date(dateStr);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const todayStr = today.toISOString().split('T')[0];
  const yesterdayStr = yesterday.toISOString().split('T')[0];

  if (dateStr === todayStr) {
    return '今天';
  } else if (dateStr === yesterdayStr) {
    return '昨天';
  } else {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}

function switchTab(tabName) {
  const tabs = document.querySelectorAll('.tab');
  const tabContents = document.querySelectorAll('.tab-content');

  tabs.forEach(tab => {
    tab.classList.remove('active');
  });

  tabContents.forEach(content => {
    content.classList.remove('active');
  });

  const activeTab = document.querySelector(`[data-tab="${tabName}"]`);
  const activeContent = document.getElementById(`tab-${tabName}`);

  if (activeTab) activeTab.classList.add('active');
  if (activeContent) activeContent.classList.add('active');

  if (tabName === 'chart') {
    updateChart();
  }
}

function initializeChart() {
  if (typeof Chart === 'undefined') {
    console.log('Chart.js 未加载，无法显示图表');
    return;
  }

  const ctx = document.getElementById('weight-chart');
  if (!ctx) return;

  const records = dataStore.loadWeightRecords();
  const sortedRecords = [...records].sort((a, b) => new Date(a.date) - new Date(b.date));

  const labels = sortedRecords.map(record => {
    const date = new Date(record.date);
    return `${date.getMonth() + 1}/${date.getDate()}`;
  });

  const weights = sortedRecords.map(record => record.weight);

  weightChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [{
        label: '体重 (kg)',
        data: weights,
        borderColor: 'rgba(102, 126, 234, 1)',
        backgroundColor: 'rgba(102, 126, 234, 0.1)',
        borderWidth: 3,
        fill: true,
        tension: 0.4,
        pointBackgroundColor: 'rgba(102, 126, 234, 1)',
        pointBorderColor: '#fff',
        pointBorderWidth: 2,
        pointRadius: 6,
        pointHoverRadius: 8
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: true,
          position: 'top',
          labels: {
            font: {
              size: 14,
              family: 'Microsoft YaHei'
            }
          }
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              return `体重: ${context.parsed.y} kg`;
            }
          }
        }
      },
      scales: {
        x: {
          grid: {
            display: false
          },
          ticks: {
            font: {
              family: 'Microsoft YaHei'
            }
          }
        },
        y: {
          grid: {
            color: 'rgba(0, 0, 0, 0.05)'
          },
          ticks: {
            font: {
              family: 'Microsoft YaHei'
            },
            callback: function(value) {
              return value + ' kg';
            }
          },
          beginAtZero: false
        }
      }
    }
  });
}

function updateChart() {
  if (typeof Chart === 'undefined') {
    return;
  }

  if (!weightChart) {
    initializeChart();
    return;
  }

  const records = dataStore.loadWeightRecords();
  const sortedRecords = [...records].sort((a, b) => new Date(a.date) - new Date(b.date));

  const labels = sortedRecords.map(record => {
    const date = new Date(record.date);
    return `${date.getMonth() + 1}/${date.getDate()}`;
  });

  const weights = sortedRecords.map(record => record.weight);

  weightChart.data.labels = labels;
  weightChart.data.datasets[0].data = weights;
  weightChart.update();
}
