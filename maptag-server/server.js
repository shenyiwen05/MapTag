require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const axios = require('axios');
const jwt = require('jsonwebtoken');
const multer = require('multer'); 
const path = require('path');
const JWT_SECRET = process.env.JWT_SECRET;
const app = express();
const port = 3000;

app.use(cors());
app.use(express.json());

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

const storage = multer.diskStorage({
  // destination 决定文件存储的路径
  destination: function (req, file, cb) {
    cb(null, 'uploads/'); // 所有文件都存放在 'uploads/' 文件夹下
  },
  // filename 决定文件的名字
  filename: function (req, file, cb) {
    // 为了避免文件名冲突，我们用 时间戳 + 原始文件名后缀 的方式生成一个唯一的文件名
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});
const upload = multer({ storage: storage });

const dbConnectionString = process.env.DB_CONNECTION_STRING;
mongoose.connect(dbConnectionString)
  .then(() => console.log('成功连接到 MongoDB Atlas！'))
  .catch((err) => console.error('连接到 MongoDB 失败:', err));


// =================================================================
//  1.  模型定义 (SCHEMA & MODEL DEFINITIONS)
// =================================================================

// --- 用户模型定义 (User Model) --- (保持不变)
const userSchema = new mongoose.Schema({
    openid: { type: String, required: true, unique: true },
    nickname: { type: String, default: '微信用户' },
    avatarUrl: { type: String, default: '' },
}, { timestamps: true });

const User = mongoose.model('User', userSchema);


// --- 活动模型定义 (Event Model) ---
// 文件: server.js
// 文件: server.js

// --- 活动模型定义 (Event Model) ---
const eventSchema = new mongoose.Schema({
    title: { type: String, required: true },
    detail: String,
    creator: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },

    // 【重大修改】移除 participants，替换为 applicants
    // applicants 是一个数组，每个元素都是一个包含了申请人信息和状态的对象
    applicants: [{
        user: { // 申请人的 User ObjectId
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        status: { // 申请的状态
            type: String,
            enum: ['pending', 'approved', 'rejected'], // 状态只能是这三种之一
            default: 'pending' // 默认状态是“待处理”
        }
    }],
    
    location: {
        type: {
            type: String,
            enum: ['Point'],
            required: true
        },
        coordinates: {
            type: [Number],
            required: true
        }
    }
}, { timestamps: true }); 
eventSchema.index({ location: '2dsphere' });

const Event = mongoose.model('Event', eventSchema);


// =================================================================
//  2. API 接口路由 (API ROUTES)
// =================================================================
// --- POST /login 接口 ---
app.post('/login', async (req, res) => {
  try {
    const { code } = req.body;
    if (!code) return res.status(400).json({ message: '缺少 code 参数' });
    const appId = process.env.WECHAT_APP_ID;
    const appSecret = process.env.WECHAT_APP_SECRET;
    const url = `https://api.weixin.qq.com/sns/jscode2session?appid=${appId}&secret=${appSecret}&js_code=${code}&grant_type=authorization_code`;
    const wechatResponse = await axios.get(url);
    const wechatData = wechatResponse.data;

    if (wechatData.errcode) {
      return res.status(500).json({ message: '微信登录失败', error: wechatData });
    }

    const { openid } = wechatData;
    const user = await User.findOneAndUpdate(
      { openid: openid },
      { $setOnInsert: { openid: openid } },
      { upsert: true, new: true }
    );

    const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: '7d' });

    res.status(200).json({
      message: '登录成功',
      user: user,
      token: token
    });

  } catch (err) {
    console.error('登录接口出错:', err);
    res.status(500).json({ message: '服务器内部错误' });
  }
});
// --- POST /login 接口 --- (保持不变)
// 文件: server.js

// 文件: server.js

// --- 【修改】POST /events/:id/apply 接口，用于用户申请加入活动 ---
app.post('/events/:id/apply', async (req, res) => {
    try {
        // 1. 身份验证 (保持不变)
        const authHeader = req.headers['authorization'];
        if (!authHeader) { return res.status(401).json({ message: '认证失败' }); }
        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, JWT_SECRET);
        const userId = decoded.userId;
        
        const eventId = req.params.id;

        const event = await Event.findById(eventId);
        if (!event) { return res.status(404).json({ message: '活动不存在' }); }

        // 2. 【核心逻辑】检查用户是否已经申请过
        const existingApplicant = event.applicants.find(app => app.user.equals(userId));

        if (existingApplicant) {
            // 如果已经存在，就告诉用户不要重复申请
            return res.status(400).json({ message: '您已提交过申请，请勿重复操作' });
        }
        
        // 3. 将新申请人添加到 applicants 数组中，状态默认为 'pending'
        event.applicants.push({ user: userId });
        await event.save();
        
        res.status(200).json({ message: '申请已提交，等待创建者审核' });

    } catch (err) {
        console.error('申请加入活动接口出错:', err);
        res.status(500).json({ message: '服务器内部错误' });
    }
});

// --- GET /events 接口 --- (保持不变)
// server.js -> GET /events


app.get('/events', async (req, res) => {
  try {
    const events = await Event.find({})
      .populate('creator', 'nickname avatarUrl')
      // 【修改】使用嵌套 populate 来填充 applicants 数组中每个对象的 user 字段
      .populate({
          path: 'applicants.user', // 指定要填充的路径
          select: 'nickname avatarUrl' // 只选择需要的字段
      });

    res.json(events);
  } catch (err) {
    res.status(500).json({ message: '服务器内部错误' });
  }
});
// --- POST /events 接口 ---
// 【核心修改 #2】我们不再需要 seedDatabase，因为登录后就有真实用户了
// 接口逻辑本身不需要修改，但我们知道它现在会接收并保存 creator 字段了
app.post('/events', async (req, res) => {
  console.log('收到创建新活动的请求，数据为:', req.body);
  try {
    // 前端会把 creator 的 _id 一起发过来，Mongoose 会自动保存
    const newEvent = new Event(req.body);
    const savedEvent = await newEvent.save();
    res.status(201).json(savedEvent);
  } catch (err) {
    console.error('创建 event 失败:', err);
    res.status(500).json({ message: '创建失败，服务器内部错误' });
  }
});

// --- 【新增】PUT /users/profile 接口，用于更新用户信息 ---
// "PUT" 通常用于“更新/替换”一个已存在的资源

app.post('/users/profile', upload.single('avatar'), async (req, res) => {
  try {
    const authHeader = req.headers['authorization'];
    if (!authHeader || !authHeader.startsWith('Bearer ')) { return res.status(401).json({ message: '认证失败：缺少 Token' }); }
    const token = authHeader.split(' ')[1];
    let decoded;
    try { decoded = jwt.verify(token, JWT_SECRET); } catch (err) { return res.status(401).json({ message: '认证失败：无效的 Token' }); }
    
    const userId = decoded.userId;
    const { nickname } = req.body; // 从表单数据中获取 nickname
    
    const updateData = {
        nickname: nickname
    };

    // 如果有文件被上传 (req.file 存在)，说明用户本次操作更新了头像
    if (req.file) {
      // 构造头像的永久 URL
      // 【重要】请将这里的 IP 地址替换为你的局域网IP或 ngrok 地址
      const avatarUrl = `http://192.168.20.1:3000/uploads/${req.file.filename}`;
      updateData.avatarUrl = avatarUrl;
    }

    const updatedUser = await User.findByIdAndUpdate(userId, updateData, { new: true });

    if (!updatedUser) { return res.status(404).json({ message: '用户不存在' }); }
    res.status(200).json({ message: '用户信息更新成功', user: updatedUser });
  } catch (err) {
    console.error('更新用户信息接口出错:', err);
    res.status(500).json({ message: '服务器内部错误' });
  }
});

// 文件: server.js

// --- 【新增】POST /events/:id/applications/handle 接口，用于创建者处理申请 ---
app.post('/events/:id/applications/handle', async (req, res) => {
    try {
        // 1. 身份验证，确认操作者是登录用户
        const authHeader = req.headers['authorization'];
        if (!authHeader) { return res.status(401).json({ message: '认证失败' }); }
        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, JWT_SECRET);
        const creatorId = decoded.userId;

        const eventId = req.params.id;
        // 从请求体中获取要操作的申请人ID (applicantId) 和操作决定 (action)
        const { applicantId, action } = req.body;

        if (!applicantId || !['approve', 'reject'].includes(action)) {
            return res.status(400).json({ message: '参数错误' });
        }

        const event = await Event.findById(eventId);
        if (!event) { return res.status(404).json({ message: '活动不存在' }); }

        // 2. 【权限验证】确认操作者就是活动的创建者
        if (!event.creator.equals(creatorId)) {
            return res.status(403).json({ message: '无权操作：您不是该活动的创建者' });
        }

        // 3. 【核心逻辑】找到对应的申请并更新其状态
        const applicant = event.applicants.find(app => app.user.equals(applicantId));
        if (!applicant) {
            return res.status(404).json({ message: '申请不存在' });
        }

        if (action === 'approve') {
            applicant.status = 'approved';
        } else { // action === 'reject'
            applicant.status = 'rejected';
        }
        
        await event.save();

        res.status(200).json({ message: `操作成功：已${action === 'approve' ? '同意' : '拒绝'}申请` });

    } catch (err) {
        console.error('处理申请接口出错:', err);
        res.status(500).json({ message: '服务器内部错误' });
    }
});

// 文件: server.js

// --- 【新增】GET /users/me/created-events 接口 ---
// 获取当前登录用户创建的所有活动
app.get('/users/me/created-events', async (req, res) => {
    try {
        const authHeader = req.headers['authorization'];
        if (!authHeader) { return res.status(401).json({ message: '认证失败' }); }
        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, JWT_SECRET);
        const userId = decoded.userId;

        const events = await Event.find({ creator: userId })
            .populate('creator', 'nickname avatarUrl')
            .populate({
                path: 'applicants.user',
                select: 'nickname avatarUrl'
            });

        res.json(events);
    } catch (err) {
        res.status(500).json({ message: '服务器内部错误' });
    }
});

// --- 【新增】GET /users/me/joined-events 接口 ---
// 获取当前登录用户已成功加入 (status: 'approved') 的所有活动
// 文件: server.js

// --- 【重大修改】将 "joined-events" 接口升级为 "applied-events" ---
// 它将返回当前用户所有申请过的活动 (无论申请状态如何)
app.get('/users/me/applied-events', async (req, res) => {
    try {
        const authHeader = req.headers['authorization'];
        if (!authHeader) { return res.status(401).json({ message: '认证失败' }); }
        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, JWT_SECRET);
        const userId = decoded.userId;

        // 【核心修改】查询逻辑变得更简单
        // 只要 applicants 数组中，存在一个元素的 user 字段等于当前用户ID，就匹配成功
        const events = await Event.find({
            'applicants.user': userId,
        })
        .populate('creator', 'nickname avatarUrl')
        .populate({
            path: 'applicants.user',
            select: 'nickname avatarUrl'
        });

        res.json(events);
    } catch (err) {
        res.status(500).json({ message: '服务器内部错误' });
    }
});

// 文件: server.js

// --- 【新增】GET /events/:id 接口，用于获取单个活动的详细信息 ---
app.get('/events/:id', async (req, res) => {
    try {
        const eventId = req.params.id;
        const event = await Event.findById(eventId)
            .populate('creator', 'nickname avatarUrl')
            .populate({
                path: 'applicants.user',
                select: 'nickname avatarUrl'
            });

        if (!event) {
            return res.status(404).json({ message: '活动不存在' });
        }
        
        res.json(event);
    } catch (err) {
        res.status(500).json({ message: '服务器内部错误' });
    }
});

app.get('/', (req, res) => {
  res.json({ message: '“地图贴贴”后端服务器已连接到数据库！' });
});


// =================================================================
//  3. 服务器启动
// =================================================================

app.listen(port, () => {
  console.log(`服务器已成功启动，正在 http://localhost:${port} 运行`);
});


// 【修改】我们不再需要 seedDatabase 函数了，可以安全地删除它
// 因为我们现在可以创建真实用户发布的真实数据了