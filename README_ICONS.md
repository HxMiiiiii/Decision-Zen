# 图标生成说明

本项目提供了三种方式生成插件图标：

## 方式一：Python 脚本（推荐，最简单）

### 安装依赖
```bash
pip install Pillow
```

### 运行脚本
```bash
python generate_icons.py
```

## 方式二：Node.js + Sharp（推荐，速度快）

### 安装依赖
```bash
npm install sharp
```

### 运行脚本
```bash
node generate_icons_simple.js
```

或者使用 npm：
```bash
npm install
npm run generate-icons
```

## 方式三：Node.js 纯 JavaScript（无需额外依赖）

### 运行脚本
```bash
node generate_icons.js
```

注意：此方式生成的图标质量可能不如前两种方式。

---

## 生成的文件

运行任一脚本后，会在项目目录下生成：
- `icon16.png` (16x16 像素)
- `icon48.png` (48x48 像素)
- `icon128.png` (128x128 像素)

所有图标使用深蓝色 (#001F3F) 作为主色调，并带有浅蓝色装饰圆圈。
