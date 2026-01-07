/**
 * 生成 Decision Zen 插件图标（简化版 - 使用 sharp 库）
 * 需要安装: npm install sharp
 */

const sharp = require('sharp');

// 深蓝色 (#001F3F)
const COLOR = { r: 0, g: 31, b: 63 };
const ACCENT_COLOR = { r: 0, g: 63, b: 127 };

// 图标尺寸
const SIZES = [16, 48, 128];

async function createIcon(size) {
  // 创建 SVG 字符串
  const svg = `
    <svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
      <rect width="${size}" height="${size}" fill="rgb(${COLOR.r}, ${COLOR.g}, ${COLOR.b})"/>
      <circle cx="${size / 2}" cy="${size / 2}" r="${size / 3}" fill="rgb(${ACCENT_COLOR.r}, ${ACCENT_COLOR.g}, ${ACCENT_COLOR.b})"/>
    </svg>
  `;
  
  // 使用 sharp 转换为 PNG
  return await sharp(Buffer.from(svg))
    .png()
    .toBuffer();
}

async function main() {
  console.log('正在生成图标...\n');
  
  for (const size of SIZES) {
    const filename = `icon${size}.png`;
    try {
      const buffer = await createIcon(size);
      require('fs').writeFileSync(filename, buffer);
      console.log(`✓ 已生成: ${filename} (${size}x${size})`);
    } catch (error) {
      console.error(`✗ 生成失败: ${filename}`, error.message);
    }
  }
  
  console.log('\n所有图标生成完成！');
}

main().catch(console.error);
