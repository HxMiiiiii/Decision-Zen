#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
生成 Decision Zen 插件图标
生成三个尺寸的深蓝色占位图标：16x16, 48x48, 128x128
"""

try:
    from PIL import Image, ImageDraw
except ImportError:
    print("错误: 需要安装 Pillow 库")
    print("请运行: pip install Pillow")
    exit(1)

# 深蓝色 (#001F3F)
COLOR = (0, 31, 63)

# 图标尺寸
SIZES = [16, 48, 128]

def create_icon(size):
    """创建指定尺寸的图标"""
    # 创建图像
    img = Image.new('RGB', (size, size), color=COLOR)
    
    # 可选：添加简单的装饰（圆形或文字）
    draw = ImageDraw.Draw(img)
    
    # 在中心绘制一个浅色圆圈（可选装饰）
    center = size // 2
    radius = size // 3
    # 使用稍浅的蓝色作为装饰
    accent_color = (0, 63, 127)
    draw.ellipse(
        [center - radius, center - radius, center + radius, center + radius],
        fill=accent_color,
        outline=None
    )
    
    return img

def main():
    """主函数"""
    print("正在生成图标...")
    
    for size in SIZES:
        filename = f"icon{size}.png"
        img = create_icon(size)
        img.save(filename, 'PNG')
        print(f"✓ 已生成: {filename} ({size}x{size})")
    
    print("\n所有图标生成完成！")

if __name__ == "__main__":
    main()
