// 提取网页标题和正文内容
function extractPageContent() {
  // 获取标题
  const title = document.title || '';
  
  // 提取正文内容
  // 优先选择常见的正文容器
  const contentSelectors = [
    'article',
    'main',
    '[role="main"]',
    '.content',
    '.post-content',
    '.article-content',
    '#content',
    'body'
  ];
  
  let contentText = '';
  let contentElement = null;
  
  // 尝试找到正文容器
  for (const selector of contentSelectors) {
    contentElement = document.querySelector(selector);
    if (contentElement && contentElement !== document.body) {
      break;
    }
  }
  
  // 如果没有找到特定容器，使用body
  if (!contentElement || contentElement === document.body) {
    contentElement = document.body;
  }
  
  // 提取文本内容
  const walker = document.createTreeWalker(
    contentElement,
    NodeFilter.SHOW_TEXT,
    {
      acceptNode: function(node) {
        // 跳过script和style标签
        const parent = node.parentElement;
        if (parent && (parent.tagName === 'SCRIPT' || parent.tagName === 'STYLE')) {
          return NodeFilter.FILTER_REJECT;
        }
        // 跳过隐藏元素
        if (parent && (parent.style.display === 'none' || parent.style.visibility === 'hidden')) {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    }
  );
  
  const textNodes = [];
  let node;
  while (node = walker.nextNode()) {
    const text = node.textContent.trim();
    if (text.length > 0) {
      textNodes.push(text);
    }
  }
  
  // 合并文本并截取前500字
  contentText = textNodes.join(' ').replace(/\s+/g, ' ').trim();
  
  // 截取前500个字符（中英文混合）
  if (contentText.length > 500) {
    contentText = contentText.substring(0, 500) + '...';
  }
  
  return {
    title: title,
    content: contentText,
    url: window.location.href
  };
}

// 监听来自popup的消息
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'extractContent') {
    try {
      const pageContent = extractPageContent();
      sendResponse({ success: true, data: pageContent });
    } catch (error) {
      sendResponse({ success: false, error: error.message });
    }
  }
  return true; // 保持消息通道开放以支持异步响应
});
