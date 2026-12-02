// 你的 Google 設定。這些值本來就是公開的，資料安全靠 Firestore 規則和家庭代碼。
window.APP_CONFIG = {
  // 家人共用庫存：Firebase 專案 work-helper-5dae9
  firebase: {
    apiKey: "AIzaSyCneAafQqMRIpyBGAKN8l2rmnJ4vXk97oI",
    authDomain: "work-helper-5dae9.firebaseapp.com",
    projectId: "work-helper-5dae9",
    storageBucket: "work-helper-5dae9.firebasestorage.app",
    messagingSenderId: "514802791093",
    appId: "1:514802791093:web:fa9f1d7e5bd5fe7479c4fc"
  },
  familyCode: "KO9LP-X0LR7-OG46H-80NB2",  // 全家共用的庫存位置，打開 App 就自動同步
  vapidPublicKey: "BGQqXTabF2Z73xcBoQ8u9v-MUEAFXo-A9O7BN4Lh2wWkaBT7K_l_ecjA5x5rL4m79oUoGZNrmUMzqw8qwSKwjDQ",  // 中午提醒的公開金鑰（私密金鑰放在 GitHub Secrets）
  googleMapsKey: ""    // 門牌定位：使用者決定不做（需綁卡）
};
