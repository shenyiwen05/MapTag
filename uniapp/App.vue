<script>
	export default {
		// 【新增】globalData，这是一个简易的全局状态管理方案
		// 我们将把登录后的用户信息存放在这里，方便所有页面随时取用
		globalData: {
			userInfo: null
		},
		onLaunch: function() {
			console.log('App Launch: 小程序启动');
			
			// 【核心】调用我们自己封装的登录函数
			this.performLogin();
		},
		onShow: function() {
			console.log('App Show');
		},
		onHide: function() {
			console.log('App Hide');
		},
		methods: {
			// 【新增】封装一个执行登录的核心函数
			performLogin() {
				// 1. 调用 uni.login() 获取临时登录凭证 code
				uni.login({
					provider: 'weixin',
					success: (loginRes) => {
						console.log("成功获取到临时 code:", loginRes.code);
						
						// 2. 将 code 发送到我们的后端服务器
						uni.request({
							// 【重要】请再次确认 IP 地址是否正确
							url: 'http://192.168.20.1:3000/login',
							method: 'POST',
							data: {
								code: loginRes.code
							},
							success: (res) => {
							    if (res.statusCode === 200 && res.data.token) { // 【修改】确认返回了 token
							        console.log("后端登录成功，返回的用户信息:", res.data.user);
							        console.log("成功获取到 Token:", res.data.token);
							        
							        // 保存用户信息 (保持不变)
							        this.globalData.userInfo = res.data.user;
							        uni.setStorageSync('userInfo', res.data.user);
							
							        // 【新增】将 Token 保存到本地缓存，这是我们的“门禁卡”
							        uni.setStorageSync('token', res.data.token);
							        
							    } else {
							        console.error("后端返回错误或缺少token:", res.data);
							    }
							},
							fail: (err) => {
								console.error("请求登录接口失败:", err);
							}
						});
					},
					fail: (err) => {
						console.error("uni.login 调用失败:", err);
					}
				});
			}
		}
	}
</script>

<style>
	/* App.vue 的样式是全局样式，我们暂时不需要修改它 */
</style>