/**
 * 生成 Decision Zen 插件图标
 * 生成三个尺寸的深蓝色占位图标：16x16, 48x48, 128x128
 */

const fs = require('fs');
const path = require('path');

// 深蓝色 (#001F3F) 的 RGB 值
const COLOR = { r: 0, g: 31, b: 63 };
const ACCENT_COLOR = { r: 0, g: 63, b: 127 }; // 稍浅的蓝色用于装饰

// 图标尺寸
const SIZES = [16, 48, 128];

/**
 * 创建 PNG 图像的二进制数据（纯 JavaScript 实现）
 */
function createPNG(size) {
  const width = size;
  const height = size;
  
  // PNG 文件头
  const pngSignature = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]);
  
  // 创建图像数据（RGB格式）
  const pixelData = Buffer.alloc(width * height * 3);
  const center = size / 2;
  const radius = size / 3;
  
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 3;
      const dx = x - center;
      const dy = y - center;
      const dist = Math.sqrt(dx * dx + dy * dy);
      
      // 如果在圆圈内，使用装饰色
      if (dist <= radius) {
        pixelData[idx] = ACCENT_COLOR.r;
        pixelData[idx + 1] = ACCENT_COLOR.g;
        pixelData[idx + 2] = ACCENT_COLOR.b;
      } else {
        // 否则使用主色
        pixelData[idx] = COLOR.r;
        pixelData[idx + 1] = COLOR.g;
        pixelData[idx + 2] = COLOR.b;
      }
    }
  }
  
  // 压缩图像数据（使用简单的 zlib 压缩）
  // 注意：这是一个简化版本，实际 PNG 编码更复杂
  // 为了简单，我们使用 Node.js 内置的 zlib
  const zlib = require('zlib');
  const compressed = zlib.deflateSync(pixelData);
  
  // 构建 IHDR chunk
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8; // bit depth
  ihdrData[9] = 2; // color type (RGB)
  ihdrData[10] = 0; // compression method
  ihdrData[11] = 0; // filter method
  ihdrData[12] = 0; // interlace method
  
  const ihdrCRC = calculateCRC(Buffer.concat([Buffer.from('IHDR'), ihdrData]));
  const ihdrChunk = Buffer.concat([
    Buffer.alloc(4, 0).writeUInt32BE(ihdrData.length, 0) && Buffer.alloc(4, 0),
    Buffer.from('IHDR'),
    ihdrData,
    Buffer.alloc(4, 0).writeUInt32BE(ihdrCRC, 0) && Buffer.alloc(4, 0)
  ]);
  
  // 构建 IDAT chunk
  const idatCRC = calculateCRC(Buffer.concat([Buffer.from('IDAT'), compressed]));
  const idatChunk = Buffer.concat([
    Buffer.alloc(4, 0).writeUInt32BE(compressed.length, 0) && Buffer.alloc(4, 0),
    Buffer.from('IDAT'),
    compressed,
    Buffer.alloc(4, 0).writeUInt32BE(idatCRC, 0) && Buffer.alloc(4, 0)
  ]);
  
  // IEND chunk
  const iendCRC = calculateCRC(Buffer.from('IEND'));
  const iendChunk = Buffer.concat([
    Buffer.from([0x00, 0x00, 0x00, 0x00]),
    Buffer.from('IEND'),
    Buffer.alloc(4, 0).writeUInt32BE(iendCRC, 0) && Buffer.alloc(4, 0)
  ]);
  
  // 组合 PNG 文件
  return Buffer.concat([pngSignature, ihdrChunk, idatChunk, iendChunk]);
}

/**
 * 计算 PNG CRC32
 */
function calculateCRC(data) {
  const crcTable = [];
  for (let i = 0; i < 256; i++) {
    let crc = i;
    for (let j = 0; j < 8; j++) {
      crc = (crc & 1) ? (0xEDB88320 ^ (crc >>> 1)) : (crc >>> 1);
    }
    crcTable[i] = crc;
  }
  
  let crc = 0xFFFFFFFF;
  for (let i = 0; i < data.length; i++) {
    crc = crcTable[(crc ^ data[i]) & 0xFF] ^ (crc >>> 8);
  }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

// 使用 canvas 库的简化版本（如果可用）
function createIconWithCanvas(size) {
  try {
    const { createCanvas } = require('canvas');
    const canvas = createCanvas(size, size);
    const ctx = canvas.getContext('2d');
    
    // 填充背景色
    ctx.fillStyle = `rgb(${COLOR.r}, ${COLOR.g}, ${COLOR.b})`;
    ctx.fillRect(0, 0, size, size);
    
    // 绘制装饰圆圈
    ctx.fillStyle = `rgb(${ACCENT_COLOR.r}, ${ACCENT_COLOR.g}, ${ACCENT_COLOR.b})`;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 3, 0, Math.PI * 2);
    ctx.fill();
    
    return canvas.toBuffer('image/png');
  } catch (e) {
    return null;
  }
}

/**
 * 主函数
 */
function main() {
  console.log('正在生成图标...\n');
  
  // 优先尝试使用 canvas 库
  let useCanvas = false;
  try {
    require('canvas');
    useCanvas = true;
    console.log('使用 canvas 库生成图标...\n');
  } catch (e) {
    console.log('未找到 canvas 库，使用纯 JavaScript 实现...\n');
    console.log('提示: 安装 canvas 库可获得更好的效果: npm install canvas\n');
  }
  
  SIZES.forEach(size => {
    const filename = `icon${size}.png`;
    let buffer;
    
    if (useCanvas) {
      buffer = createIconWithCanvas(size);
    } else {
      buffer = createPNG(size);
    }
    
    if (buffer) {
      fs.writeFileSync(filename, buffer);
      console.log(`✓ 已生成: ${filename} (${size}x${size})`);
    } else {
      console.error(`✗ 生成失败: ${filename}`);
    }
  });
  
  console.log('\n所有图标生成完成！');
}

// 运行
main();
