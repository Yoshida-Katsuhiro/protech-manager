const express = require('express');
const cors = require('cors');
const multer = require('multer');
const multerS3 = require('multer-s3');
const { Pool } = require('pg');
const bcrypt = require('bcrypt');
const { S3Client, PutObjectCommand, DeleteObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
require('dotenv').config();
const jwt = require('jsonwebtoken');



const app = express();
const PORT = process.env.PORT || 3001;

const saltRounds = 10;

// Database 設定
const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
  ssl: {
    rejectUnauthorized: false
  }
});

// AWS S3 設定
const s3Client = new S3Client({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

const upload = multer({
  storage: multerS3({
    s3: s3Client,
    bucket: process.env.AWS_S3_BUCKET_NAME,
    contentType: multerS3.AUTO_CONTENT_TYPE, // これでブラウザで画像として開けるようになる
    key: function (req, file, cb) {
      // 保存するファイル名を決める
      cb(null, `properties/${Date.now().toString()}_${file.originalname}`);
    }
  })
})



app.use(cors());
app.use(express.json());





// --- 認証ミドルウェア (ガードマン) ---
const authenticateToken = (req, res, next) => {

  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  console.log('--- Auth Middleware ---');
  console.log('受信したトークン:', token);


  if (!token) {
    console.log('トークンがありません');
    return res.status(401).json({ error: 'トークンがありません。ログインしてください。' });
  }


  jwt.verify(token, process.env.JWT_SECRET || 'your_secret_key', (err, user) => {
    if (err) {
      console.log('トークン検証エラー:', err.message);
      return res.status(403).json({ error: 'トークンが無効です' });
    }
    console.log('検証成功。ユーザーID:', user.userId);
    req.user = user;
    next();
  });
};


// --- 認証 API ---

// --- ログイン API ---
app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const userResult = await pool.query(
      'SELECT id, username, email, password_hash FROM users WHERE email = $1',
      [email]
    );

    if (userResult.rows.length === 0) {
      return res.status(401).json({ message: "メールアドレスが登録されていません" });
    }

    const user = userResult.rows[0];
    const isMatch = await bcrypt.compare(password, user.password_hash);

    if (isMatch) {
      const token = jwt.sign(
        { userId: user.id, email: user.email }, // ペイロード (req.user に入る中身)
        process.env.JWT_SECRET || 'your_secret_key', // シークレットキー
        { expiresIn: '500h' } // 有効期限
      );

      return res.json({
        success: true,
        token: token,
        user: { id: user.id, name: user.username, email: user.email }
      });
    } else {
      return res.status(401).json({ message: "パスワードが正しくありません" });
    }
  } catch (error) {
    console.error('Login Error:', error);
    return res.status(500).json({ error: 'サーバー内部エラーが発生しました' });
  }
});


// --- サインアップ API ---
app.post('/api/signup', async (req, res) => {
  const { username, email, password } = req.body;
  try {
    // パスワードをハッシュ化
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    const userResult = await pool.query(
      `INSERT INTO public.users (username, email, password_hash, created_at)
       VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
       RETURNING id, username, email`,
      [username, email, hashedPassword]
    );

    const newUser = userResult.rows[0];
    return res.status(201).json({
      success: true,
      message: "ユーザー登録が完了しました",
      user: { id: newUser.id, name: newUser.username, email: newUser.email }
    });
  } catch (error) {
    console.error('Signup Error:', error);
    if (error.code === '23505') {
      return res.status(400).json({ message: "このメールアドレスは既に登録されています" });
    }
    return res.status(500).json({ error: 'サーバー内部エラーが発生しました' });
  }
});

// --- S3 API ---
app.post('/api/s3-presigned-url', async (req, res) => {
  try {
    const { filename, contentType } = req.body;
    const key = `properties/${Date.now()}_${filename}`;
    const command = new PutObjectCommand({
      Bucket: process.env.AWS_S3_BUCKET_NAME,
      Key: key,
      ContentType: contentType,
    });
    const uploadUrl = await getSignedUrl(s3Client, command, { expiresIn: 60 });
    return res.json({ uploadUrl, key });
  } catch (error) {
    console.error('S3 Error:', error);
    return res.status(500).json({ error: '署名付きURLの発行に失敗しました' });
  }
});




// --- 建物関連 API ---


// --- 建物登録 API ---
app.post('/api/buildings', authenticateToken, upload.single('image'), async (req, res) => {
  // 画像以外のデータは req.body に入る
  const { name, address, build_year, total_floors, nearest_station, walking_minutes } = req.body;
  const created_by_id = req.user.userId;

  // S3に保存されたファイルのURLを取得
  // req.file が存在すればそのURLを、なければ既存のロジック（空配列など）にする
  const imageUrl = req.file ? req.file.location : null;
  const image_urls = imageUrl ? [imageUrl] : [];

  try {
    const result = await pool.query(
      `INSERT INTO buildings (
        name, address, build_year, total_floors, nearest_station, 
        walking_minutes, image_urls, created_by_id
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [
        name,
        address,
        build_year === "" ? null : Number(build_year),
        total_floors === "" ? null : Number(total_floors),
        nearest_station,
        walking_minutes === "" ? null : Number(walking_minutes),
        image_urls,
        created_by_id
      ]
    );
    return res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('DB Insert Error:', error);
    return res.status(500).json({ error: '建物の保存に失敗しました' });
  }
});



// --- 建物全取得 API ---
app.get('/api/buildings', async (req, res) => {
  const { sort } = req.query;

  let orderBy = 'ORDER BY created_at DESC';

  if (sort === 'build_year_asc') {
    orderBy = 'ORDER BY build_year ASC';
  } else if (sort === 'walking_minutes') {
    orderBy = 'ORDER BY walking_minutes ASC';
  } else if (sort === 'oldest') {
    orderBy = 'ORDER BY created_at ASC';
  } else if (sort === 'newest') {
    orderBy = 'ORDER BY created_at DESC';
  }


  try {
    const result = await pool.query(`SELECT * FROM buildings ${orderBy}`);
    return res.status(200).json(result.rows);
  } catch (error) {
    console.error('DB Insert Error:', error);
    return res.status(500).json({ error: '部屋の取得に失敗しました' });
  }
});

// --- 建物個別取得 API ---
app.get('/api/buildings/:id', async (req, res) => {

  const buildId = req.params.id

  try {
    const result = await pool.query(
      'SELECT * FROM buildings WHERE id = $1', // *1 ではなく $1
      [buildId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: '建物が見つかりません' });
    }
    return res.status(200).json(result.rows[0]);

  } catch (error) {
    console.error('DB Insert Error:', error);
    return res.status(500).json({ error: '建物の取得に失敗しました' });
  }
});

// --- 建物削除 API ---
app.delete('/api/buildings/:id', authenticateToken, async (req, res) => {
  const buildingId = req.params.id;
  const userId = req.user.userId; // ミドルウェアがヘッダーから取ってきてくれたID

  try {
    // 1. まずDBに「この物件、誰が作ったの？」と聞きに行く
    const check = await pool.query('SELECT created_by_id FROM buildings WHERE id = $1', [buildingId]);

    if (check.rows.length === 0) {
      return res.status(404).json({ error: '建物が見つかりません' });
    }

    // 2. 本人チェック（作成者IDとログイン中のIDを比較）
    if (check.rows[0].created_by_id !== userId) {
      return res.status(403).json({ error: '他人の物件を消すことはできません' });
    }

    // 3. OKなら消す
    await pool.query('DELETE FROM buildings WHERE id = $1', [buildingId]);
    return res.status(200).json({ message: '削除しました' });

  } catch (error) {
    return res.status(500).json({ error: 'サーバーエラーです' });
  }
});

// --- 建物更新 API ---
app.put('/api/buildings/:id', authenticateToken, upload.array('image', 20), async (req, res) => {
  const buildingId = req.params.id;
  const userId = req.user.userId;

  //
  const { name, address, build_year, total_floors, nearest_station, walking_minutes, deleted_images, remaining_images } = req.body;

  try {

    const check = await pool.query('SELECT created_by_id FROM buildings WHERE id = $1', [buildingId]);
    if (check.rows.length === 0) return res.status(404).json({ error: '建物が見つかりません' });
    if (Number(check.rows[0].created_by_id) !== Number(userId)) return res.status(403).json({ error: '更新権限がありません' });


    if (deleted_images) {
      const imagesToDelete = JSON.parse(deleted_images);
      for (const url of imagesToDelete) {
        const urlParts = url.split('/');
        const key = `properties/${urlParts[urlParts.length - 1]}`;
        await s3Client.send(new DeleteObjectCommand({
          Bucket: process.env.AWS_S3_BUCKET_NAME,
          Key: key,
        }));
      }
    }


    const remImages = remaining_images ? JSON.parse(remaining_images) : [];
    const newImages = req.files ? req.files.map(f => f.location) : [];
    const finalImageUrls = [...remImages, ...newImages];


    await pool.query(
      `UPDATE buildings 
       SET name = $1, address = $2, build_year = $3, total_floors = $4, 
           nearest_station = $5, walking_minutes = $6, image_urls = $7
       WHERE id = $8`,
      [
        name,
        address,
        build_year === "" ? null : Number(build_year),
        total_floors === "" ? null : Number(total_floors),
        nearest_station,
        walking_minutes === "" ? null : Number(walking_minutes),
        finalImageUrls,
        buildingId
      ]
    );

    return res.status(200).json({ message: '更新完了' });

  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'サーバーエラー' });
  }
});







// --- 部屋関連 API ---

// --- 部屋登録 API ---
app.post('/api/rooms', upload.single('image'), authenticateToken, async (req, res) => {
  if (!req.body) {
    return res.status(400).json({ error: 'リクエストボディが空です' });
  }

  const {
    building_id, room_number, floor, price, management_fee,
    deposit_fee, gratuity_fee, floor_plan, area_size, is_vacant,
  } = req.body;

  console.log("受信データ:", req.body);
  console.log("受信ファイル:", req.file);

  const created_by_id = req.user.userId;

  const imageUrl = req.file ? req.file.location : null;
  const image_urls = imageUrl ? [imageUrl] : [];
  try {
    const result = await pool.query(
      `INSERT INTO rooms (
        building_id, room_number, floor, price, management_fee, 
        deposit_fee, gratuity_fee, floor_plan, area_size, is_vacant, 
        image_urls, created_by_id
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) RETURNING *`,
      [
        building_id,
        room_number,
        floor === "" ? null : Number(floor),
        price === "" ? null : Number(price),
        management_fee === "" ? 0 : Number(management_fee),
        deposit_fee === "" ? 0 : Number(deposit_fee),
        gratuity_fee === "" ? 0 : Number(gratuity_fee),
        floor_plan,
        area_size === "" ? null : Number(area_size),
        is_vacant === 'true' || is_vacant === true, // FormDataは文字列になることがあるため
        image_urls,
        created_by_id
      ]
    );
    return res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('DB Insert Error:', error);
    return res.status(500).json({ error: '部屋の保存に失敗しました' });
  }
});


// --- 部屋全取得 API ---
app.get('/api/rooms', async (req, res) => {
  const { sort } = req.query;

  let orderBy = 'ORDER BY created_at DESC';

  if (sort === 'price_asc') {
    orderBy = 'ORDER BY price ASC';
  } else if (sort === 'price_desc') {
    orderBy = 'ORDER BY price DESC';
  } else if (sort === 'oldest') {
    orderBy = 'ORDER BY created_at ASC';
  }


  try {
    const result = await pool.query(`SELECT * FROM rooms ${orderBy}`);
    return res.status(200).json(result.rows);
  } catch (error) {
    console.error('DB Insert Error:', error);
    return res.status(500).json({ error: '部屋の取得に失敗しました' });
  }
});

// --- 部屋個別取得 API ---
app.get('/api/rooms/:id', async (req, res) => {

  const roomId = req.params.id

  try {
    const result = await pool.query(
      'SELECT * FROM rooms WHERE id = $1', // *1 ではなく $1
      [roomId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: '部屋が見つかりません' });
    }
    return res.status(200).json(result.rows[0]);

  } catch (error) {
    console.error('DB Insert Error:', error);
    return res.status(500).json({ error: '部屋の取得に失敗しました' });
  }
});

// --- 部屋削除 API ---
app.delete('/api/rooms/:id', authenticateToken, async (req, res) => {
  const roomsId = req.params.id;
  const userId = req.user.userId;
  try {

    const check = await pool.query('SELECT created_by_id FROM rooms WHERE id = $1', [roomsId]);

    if (check.rows.length === 0) {
      return res.status(404).json({ error: '部屋が見つかりません' });
    }

    console.log('DBのID:', check.rows[0].created_by_id, '型:', typeof check.rows[0].created_by_id);
    console.log('トークンのID:', userId, '型:', typeof userId);

    if (Number(check.rows[0].created_by_id) !== Number(userId)) {
      return res.status(403).json({ error: '他人の物件を消すことはできません' });
    }


    await pool.query('DELETE FROM rooms WHERE id = $1', [roomsId]);
    return res.status(200).json({ message: '削除しました' });

  } catch (error) {
    return res.status(500).json({ error: 'サーバーエラーです' });
  }
});



// --- 部屋更新 API ---
app.put('/api/rooms/:id', authenticateToken, upload.array('image', 20), async (req, res) => {
  const roomId = req.params.id;
  const userId = req.user.userId;
  const { deleted_images } = req.body;

  let remainingImages = [];
  try {
    remainingImages = req.body.remaining_images ? JSON.parse(req.body.remaining_images) : [];
  } catch (e) {
    remainingImages = [];
  }

  const { room_number, floor, price, management_fee, deposit_fee, gratuity_fee, floor_plan, area_size, is_vacant } = req.body;

  try {

    const check = await pool.query('SELECT created_by_id FROM rooms WHERE id = $1', [roomId]);
    if (check.rows.length === 0) return res.status(404).json({ error: '部屋が見つかりません' });
    if (Number(check.rows[0].created_by_id) !== Number(userId)) return res.status(403).json({ error: '権限がありません' });

    if (deleted_images) {
      try {
        const imagesToDelete = JSON.parse(deleted_images);

        for (const url of imagesToDelete) {
          const urlParts = url.split('/');
          const key = `properties/${urlParts[urlParts.length - 1]}`;

          const deleteCommand = new DeleteObjectCommand({
            Bucket: process.env.AWS_S3_BUCKET_NAME,
            Key: key,
          });

          await s3Client.send(deleteCommand);
          console.log(`S3から削除成功: ${key}`);
        }
      } catch (parseErr) {
        console.error("削除リストの解析またはS3削除に失敗:", parseErr);
      }
    }




    const newImageUrls = req.files ? req.files.map(file => file.location) : [];
    const finalImageUrls = [...remainingImages, ...newImageUrls];

    const result = await pool.query(
      `UPDATE rooms 
       SET room_number = $1, floor = $2, price = $3, management_fee = $4, 
           deposit_fee = $5, gratuity_fee = $6, floor_plan = $7, area_size = $8, 
           is_vacant = $9, image_urls = $10
       WHERE id = $11 RETURNING *`,
      [
        room_number, floor, price, management_fee, deposit_fee, gratuity_fee,
        floor_plan, area_size, is_vacant === 'true' || is_vacant === true,
        finalImageUrls,
        roomId
      ]
    );

    return res.status(200).json(result.rows[0]);
  } catch (error) {
    console.error('Room Update Error:', error);
    return res.status(500).json({ error: '部屋の更新に失敗しました' });
  }
});



const server = app.listen(PORT, () => {
  console.log("\n" + "=".repeat(50));
  console.log(` 🚀 サーバーが正常に起動しました！`);
  console.log(` 📍 動作確認用URL: http://localhost:${PORT}/api/test`);
  console.log("=".repeat(50) + "\n");

  console.log("【API エンドポイント一覧】");
  console.log(` ・建物一覧 (GET)   : http://localhost:${PORT}/api/buildings`);
  console.log(` ・テスト用 (GET)   : http://localhost:${PORT}/api/test`);
  console.log("\n※ ターミナルで上記のURLを Ctrl + クリック するとブラウザで開けます。");
  console.log("※ POSTリクエスト（登録など）はブラウザから直接は叩けないので、フロントエンド経由で試してください。");
  console.log(`🚀 サーバーが 0.0.0.0:${PORT} で外部接続を待機中です`);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`\n❌ エラー: ポート ${PORT} は既に使用されています。`);
    console.error(`   別の Node.js が動いているか確認してください。\n`);
  } else {
    console.error(`\n❌ 予期せぬエラーが発生しました: ${err.message}\n`);
  }
});