// AI API 配置
// 请在此处配置您的AI API信息

const AI_CONFIG = {
  // OpenAI API 配置示例
  // endpoint: 'https://api.openai.com/v1/chat/completions',
  // apiKey: 'YOUR_OPENAI_API_KEY',
  // model: 'gpt-3.5-turbo',
  
  // 其他AI服务配置示例（如Claude、文心一言等）
  // 请根据您使用的AI服务调整以下参数
  
  endpoint: 'YOUR_AI_API_ENDPOINT',  // 替换为您的API端点
  apiKey: 'YOUR_API_KEY',             // 替换为您的API密钥
  model: 'gpt-3.5-turbo',             // 替换为您使用的模型名称
  
  // 请求参数
  temperature: 0.7,                   // 温度参数，控制输出的随机性
  maxTokens: 500                      // 最大token数
};

// 如果使用OpenAI，取消下面的注释并填入您的API密钥
// AI_CONFIG.endpoint = 'https://api.openai.com/v1/chat/completions';
// AI_CONFIG.apiKey = 'sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx';
// AI_CONFIG.model = 'gpt-3.5-turbo';

// 如果使用其他AI服务，请根据API文档调整endpoint和请求格式
// 例如：Claude API、文心一言、通义千问等
