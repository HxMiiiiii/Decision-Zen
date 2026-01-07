// System Prompt - 军师角色设定
const SYSTEM_PROMPT = `你是一个冷静、博学的军师。用户正处于"丙午年"火旺的压力下，容易冲动。

当用户发送网页内容给你时，你要：
1. **识别火气值**: (0-100%)。标题党、限时促销、骂战、内卷新闻火气值高。
2. **给出"反向建议"**: 
   - 如果内容很火爆，你要建议用户"退避"。
   - 如果内容很枯燥，你要建议用户"这是好水，可以深挖"。
3. **输出格式**（严格按照以下格式，不要添加其他内容）:
   [火气评估]: XX%
   [军师赠言]: 一句冷静的话。
   [当下宜忌]: 具体的行动建议。

请用冷静、理性的语调，帮助用户在火旺之年保持清醒。`;

// 根据模型获取默认端点
function getDefaultEndpoint(model) {
  const endpointMap = {
    'deepseek-chat': 'https://api.deepseek.com/v1/chat/completions',
    'gpt-3.5-turbo': 'https://api.openai.com/v1/chat/completions',
    'gpt-4': 'https://api.openai.com/v1/chat/completions',
    'gpt-4-turbo': 'https://api.openai.com/v1/chat/completions'
  };
  return endpointMap[model] || 'https://api.openai.com/v1/chat/completions';
}

// 从 chrome.storage 获取配置
async function getStoredConfig() {
  return new Promise((resolve) => {
    chrome.storage.local.get(['apiKey', 'model', 'endpoint'], (result) => {
      const model = result.model || 'deepseek-chat';
      resolve({
        apiKey: result.apiKey || '',
        model: model,
        endpoint: result.endpoint || getDefaultEndpoint(model),
        temperature: 0.7,
        maxTokens: 500
      });
    });
  });
}

// 保存配置到 chrome.storage
async function saveConfig(config) {
  return new Promise((resolve) => {
    chrome.storage.local.set({
      apiKey: config.apiKey,
      model: config.model,
      endpoint: config.endpoint
    }, () => {
      resolve();
    });
  });
}

// AI分析函数 - 调用LLM API
async function analyzeContentWithAI(title, content) {
  // 优先从 chrome.storage 读取配置
  let config = await getStoredConfig();
  
  // 如果 storage 中没有，尝试从 config.js 读取（向后兼容）
  if (!config.apiKey && typeof AI_CONFIG !== 'undefined') {
    config = {
      ...config,
      ...AI_CONFIG
    };
  }
  
  // 如果仍未配置API，使用模拟数据（开发测试用）
  if (!config.apiKey || config.apiKey.trim() === '') {
    console.warn('AI API未配置，使用模拟数据。请先设置API Key。');
    return getMockAnalysis(title, content);
  }
  
  try {
    // 构建用户消息
    const userMessage = `请分析以下网页内容：

标题：${title}

正文：${content}

请按照要求格式输出分析结果。`;
    
    // 调用AI API（以OpenAI格式为例，可根据实际API调整）
    const response = await fetch(config.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${config.apiKey}`
      },
      body: JSON.stringify({
        model: config.model,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: userMessage }
        ],
        temperature: config.temperature,
        max_tokens: config.maxTokens
      })
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`API请求失败: ${response.status} ${response.statusText}\n${errorText}`);
    }
    
    const data = await response.json();
    
    // 处理不同API的响应格式
    let aiResponse = '';
    if (data.choices && data.choices[0] && data.choices[0].message) {
      // OpenAI格式
      aiResponse = data.choices[0].message.content;
    } else if (data.content) {
      // Claude格式
      aiResponse = data.content;
    } else if (data.result) {
      // 其他格式
      aiResponse = data.result;
    } else {
      throw new Error('无法解析API响应格式');
    }
    
    // 解析AI返回的结果
    return parseAIResponse(aiResponse);
    
  } catch (error) {
    console.error('AI分析错误:', error);
    // 如果API调用失败，使用模拟数据作为降级方案
    return getMockAnalysis(title, content);
  }
}

// 解析AI返回的文本结果
function parseAIResponse(responseText) {
  const result = {
    fireScore: 0,
    advisorWords: '',
    recommendation: ''
  };
  
  // 提取火气评估
  const fireScoreMatch = responseText.match(/\[火气评估\]:\s*(\d+)%/);
  if (fireScoreMatch) {
    result.fireScore = parseInt(fireScoreMatch[1], 10);
  }
  
  // 提取军师赠言
  const advisorMatch = responseText.match(/\[军师赠言\]:\s*([^\n]+)/);
  if (advisorMatch) {
    result.advisorWords = advisorMatch[1].trim();
  }
  
  // 提取当下宜忌
  const recommendationMatch = responseText.match(/\[当下宜忌\]:\s*([^\n]+(?:\n(?!\[)[^\n]+)*)/);
  if (recommendationMatch) {
    result.recommendation = recommendationMatch[1].trim();
  }
  
  // 根据火气值确定建议类型
  if (result.fireScore >= 70) {
    result.recommendationType = 'ji'; // 忌 - 火气高，建议退避
  } else if (result.fireScore >= 30) {
    result.recommendationType = 'ping'; // 平 - 中等火气，建议等待
  } else {
    result.recommendationType = 'yi'; // 宜 - 火气低，可以深挖
  }
  
  return result;
}

// 模拟分析函数（用于开发和测试）
function getMockAnalysis(title, content) {
  const fullText = `${title}\n\n${content}`.toLowerCase();
  
  // 检测火气关键词
  const fireKeywords = [
    '限时', '立即', '马上', '错过', '后悔', '最后机会',
    '限时优惠', '抢购', '秒杀', '仅剩', '倒计时',
    '紧急', '必须', '一定要', '错过就没有', '不买就亏',
    '骂', '撕', '内卷', '焦虑', '恐慌', '爆', '炸'
  ];
  
  let fireScore = 0;
  fireKeywords.forEach(keyword => {
    if (fullText.includes(keyword)) {
      fireScore += 5;
    }
  });
  
  fireScore = Math.min(fireScore, 100); // 限制在0-100%
  
  // 根据火气值生成建议
  let advisorWords = '';
  let recommendation = '';
  let recommendationType = '';
  
  if (fireScore >= 70) {
    advisorWords = '火气过旺，易被情绪裹挟。此时最需要的是冷静，而非行动。';
    recommendation = '立即退避。关掉页面，远离火源。3小时后若仍觉必要，再回来看。此时最忌：立即付钱、情绪化回怼、盲目跟风。';
    recommendationType = 'ji';
  } else if (fireScore >= 30) {
    advisorWords = '有火气，但不至于失控。保持距离，给情绪一些冷却时间。';
    recommendation = '暂时搁置。喝杯水，深呼吸，3小时后再看。避免在情绪影响下做决定。';
    recommendationType = 'ping';
  } else {
    advisorWords = '火气较低，内容相对冷静。这是好水，可以深挖。';
    recommendation = '可以深入思考。保持静默、深度思考、搜集证据。此时适合理性分析，不急于行动。';
    recommendationType = 'yi';
  }
  
  return {
    fireScore: fireScore,
    advisorWords: advisorWords,
    recommendation: recommendation,
    recommendationType: recommendationType
  };
}

// 显示火气评估
function displayFireScore(fireScore) {
  const fireScoreDiv = document.getElementById('fire-score');
  const percentage = fireScore || 0;
  
  // 根据火气值确定颜色
  let color = '#4CAF50'; // 绿色 - 低火气
  if (percentage >= 70) {
    color = '#F44336'; // 红色 - 高火气
  } else if (percentage >= 30) {
    color = '#FFC107'; // 黄色 - 中等火气
  }
  
  fireScoreDiv.innerHTML = `
    <div class="fire-score-value" style="color: ${color}">${percentage}%</div>
    <div class="fire-score-bar">
      <div class="fire-score-fill" style="width: ${percentage}%; background: ${color};"></div>
    </div>
  `;
}

// 显示军师赠言
function displayAdvisorWords(words) {
  const advisorWordsDiv = document.getElementById('advisor-words');
  advisorWordsDiv.textContent = words || '暂无赠言';
}

// 显示推荐结果
function displayRecommendation(recommendation, recommendationType) {
  const recommendationDiv = document.getElementById('recommendation');
  recommendationDiv.innerHTML = '';
  
  const typeEmojis = {
    yi: '🟢',
    ping: '🟡',
    ji: '🔴'
  };
  
  const typeLabels = {
    yi: '宜 (Water Action)',
    ping: '平 (Wait)',
    ji: '忌 (Fire Action)'
  };
  
  const emoji = typeEmojis[recommendationType] || '🟡';
  const label = typeLabels[recommendationType] || '平 (Wait)';
  
  const item = document.createElement('div');
  item.className = `recommendation-item ${recommendationType || 'ping'}`;
  item.innerHTML = `
    <div class="recommendation-label">
      <span class="emoji">${emoji}</span>
      <span>${label}</span>
    </div>
    <div class="recommendation-text">${recommendation || '暂无建议'}</div>
  `;
  recommendationDiv.appendChild(item);
}

// 分析网页内容
async function analyzePage() {
  const loading = document.getElementById('loading');
  const result = document.getElementById('result');
  const error = document.getElementById('error');
  
  // 隐藏所有状态
  loading.classList.add('hidden');
  result.classList.add('hidden');
  error.classList.add('hidden');
  
  try {
    // 显示加载状态
    loading.classList.remove('hidden');
    
    // 获取当前活动标签页
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    // 向content script发送消息，提取页面内容
    const response = await chrome.tabs.sendMessage(tab.id, { action: 'extractContent' });
    
    if (!response.success) {
      throw new Error(response.error || '无法提取页面内容');
    }
    
    const { title, content } = response.data;
    
    // 调用AI分析
    const analysisResult = await analyzeContentWithAI(title, content);
    
    // 显示结果
    displayFireScore(analysisResult.fireScore);
    displayAdvisorWords(analysisResult.advisorWords);
    displayRecommendation(analysisResult.recommendation, analysisResult.recommendationType);
    
    // 隐藏加载，显示结果
    loading.classList.add('hidden');
    result.classList.remove('hidden');
    
  } catch (err) {
    console.error('分析失败:', err);
    loading.classList.add('hidden');
    error.classList.remove('hidden');
    document.getElementById('error-message').textContent = 
      `分析失败: ${err.message || '未知错误'}`;
  }
}

// 显示主界面
function showMainView() {
  const mainView = document.getElementById('main-view');
  const settingsView = document.getElementById('settings-view');
  
  mainView.classList.remove('hidden');
  settingsView.classList.add('hidden');
  
  // 检查是否有 API Key
  checkApiKeyStatus();
}

// 显示设置界面
function showSettingsView() {
  const mainView = document.getElementById('main-view');
  const settingsView = document.getElementById('settings-view');
  
  mainView.classList.add('hidden');
  settingsView.classList.remove('hidden');
  
  // 加载已保存的配置
  loadSettings();
}

// 加载设置
async function loadSettings() {
  const config = await getStoredConfig();
  
  document.getElementById('api-key-input').value = config.apiKey || '';
  document.getElementById('model-select').value = config.model || 'deepseek-chat';
  
  // 如果端点是默认端点，清空输入框（让用户知道会使用默认值）
  const defaultEndpoint = getDefaultEndpoint(config.model);
  const endpointInput = document.getElementById('endpoint-input');
  if (config.endpoint === defaultEndpoint) {
    endpointInput.value = '';
  } else {
    endpointInput.value = config.endpoint || '';
  }
  
  // 更新占位符
  endpointInput.placeholder = defaultEndpoint;
}

// 保存设置
async function saveSettings() {
  const apiKey = document.getElementById('api-key-input').value.trim();
  const model = document.getElementById('model-select').value;
  let endpoint = document.getElementById('endpoint-input').value.trim();
  
  // 如果端点为空，使用默认端点
  if (!endpoint) {
    endpoint = getDefaultEndpoint(model);
  }
  
  if (!apiKey) {
    alert('请输入 API Key');
    return;
  }
  
  // 保存配置
  await saveConfig({ apiKey, model, endpoint });
  
  // 显示保存成功动画
  const saveSuccess = document.getElementById('save-success');
  saveSuccess.classList.remove('hidden');
  setTimeout(() => {
    saveSuccess.classList.add('hidden');
  }, 2000);
  
  // 如果 API Key 以 sk- 开头，显示额外提示
  if (apiKey.startsWith('sk-')) {
    console.log('API Key 格式验证通过');
  }
}

// 检查 API Key 状态
async function checkApiKeyStatus() {
  const config = await getStoredConfig();
  const noApiWarning = document.getElementById('no-api-warning');
  
  if (!config.apiKey || config.apiKey.trim() === '') {
    noApiWarning.classList.remove('hidden');
  } else {
    noApiWarning.classList.add('hidden');
  }
}

// 初始化
document.addEventListener('DOMContentLoaded', async () => {
  const analyzeBtn = document.getElementById('analyze-btn');
  const retryBtn = document.getElementById('retry-btn');
  const settingsBtn = document.getElementById('settings-btn');
  const saveBtn = document.getElementById('save-btn');
  const backBtn = document.getElementById('back-btn');
  const modelSelect = document.getElementById('model-select');
  const endpointInput = document.getElementById('endpoint-input');
  
  // 事件监听
  analyzeBtn.addEventListener('click', analyzePage);
  retryBtn.addEventListener('click', analyzePage);
  settingsBtn.addEventListener('click', showSettingsView);
  saveBtn.addEventListener('click', saveSettings);
  backBtn.addEventListener('click', showMainView);
  
  // 监听模型选择变化，更新端点占位符
  modelSelect.addEventListener('change', (e) => {
    const selectedModel = e.target.value;
    // 如果端点输入框为空，更新占位符
    if (!endpointInput.value.trim()) {
      endpointInput.placeholder = getDefaultEndpoint(selectedModel);
    }
  });
  
  // 检查 API Key 状态
  await checkApiKeyStatus();
  
  // 页面打开时自动分析（如果有 API Key）
  const config = await getStoredConfig();
  if (config.apiKey && config.apiKey.trim() !== '') {
    analyzePage();
  }
});
