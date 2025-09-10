<template>
	<view class="profile-page">
		<view class="card user-card">
			<button class="avatar-wrapper" open-type="chooseAvatar" @chooseavatar="onChooseAvatar">
				<image class="avatar" :src="avatarUrl"></image>
			</button>
			<view class="info-container">
				<text class="label">昵称</text>
				<input type="text" class="nickname-input" placeholder="请填写昵称" :value="nickname" @change="onNicknameChange" />
			</view>
		</view>

		<view class="card menu-card">
			<view class="menu-item" @tap="goToMyActivities">
				<text class="menu-text">我的活动</text>
				<text class="menu-arrow">›</text>
			</view>
			</view>

		<view class="save-button-container">
			<button class="save-button" @tap="saveProfile">保存信息</button>
		</view>
	</view>
</template>

<script>
	// Script 部分的逻辑与原来完全一样，无需修改
	export default {
		data() {
			return {
				avatarUrl: '/static/default_avatar.png',
				nickname: ''
			};
		},
		onShow() {
			const storedUserInfo = uni.getStorageSync('userInfo');
			if (storedUserInfo) {
				this.avatarUrl = storedUserInfo.avatarUrl || '/static/default_avatar.png';
				this.nickname = storedUserInfo.nickname || '';
			}
		},
		methods: {
			goToMyActivities() {
				uni.navigateTo({
					url: '/pages/my-activities/my-activities'
				});
			},
			onChooseAvatar(event) {
				this.avatarUrl = event.detail.avatarUrl;
			},
			onNicknameChange(event) {
				this.nickname = event.detail.value;
			},
			saveProfile() {
				uni.showLoading({ title: '保存中...' });
				
				const token = uni.getStorageSync('token');
				if (!token) {
					uni.hideLoading();
					uni.showToast({ title: '请先登录', icon: 'none' });
					return;
				}
			
				uni.uploadFile({
					url: 'http://192.168.20.1:3000/users/profile',
					filePath: this.avatarUrl,
					name: 'avatar',
					formData: {
						'nickname': this.nickname
					},
					header: {
						'Authorization': `Bearer ${token}`
					},
					success: (uploadRes) => {
						const res = JSON.parse(uploadRes.data);
						if (uploadRes.statusCode === 200) {
							uni.setStorageSync('userInfo', res.user);
							this.avatarUrl = res.user.avatarUrl; 
							this.nickname = res.user.nickname;
							uni.showToast({ title: '保存成功！', icon: 'success' });
						} else {
							uni.showToast({ title: res.message || '保存失败', icon: 'none' });
						}
					},
					fail: (err) => {
						uni.showToast({ title: '网络请求失败', icon: 'none' });
					},
					complete: () => {
						uni.hideLoading();
					}
				});
			}
		}
	}
</script>

<style scoped>
	.profile-page {
		background-color: #f7f8fa;
		min-height: 100vh;
		padding: 15px;
		box-sizing: border-box; /* 让 padding 不会撑大盒子 */
	}

	.card {
		background-color: white;
		border-radius: 8px;
		padding: 0 15px;
		margin-bottom: 15px;
		box-shadow: 0 4px 12px rgba(0,0,0,0.05);
	}

	/* 用户信息卡片 */
	.user-card {
		display: flex;
		align-items: center;
		padding: 20px 15px;
	}

	.avatar-wrapper {
		padding: 0;
		border: none !important;
		background-color: transparent;
		line-height: 1;
		margin: 0;
	}
	.avatar-wrapper::after { border: none; }
	.avatar {
		width: 60px;
		height: 60px;
		border-radius: 50%;
	}
	
	.info-container {
		flex: 1;
		margin-left: 15px;
	}
	
	.label {
		font-size: 13px;
		color: #999;
	}

	.nickname-input {
		font-size: 18px;
		font-weight: bold;
		color: #333;
		margin-top: 5px;
	}

	/* 菜单卡片 */
	.menu-item {
		display: flex;
		align-items: center;
		padding: 16px 0;
		border-bottom: 1px solid #f5f5f5;
	}
	.menu-item:last-child {
		border-bottom: none;
	}
	
	.menu-text {
		flex: 1;
		font-size: 16px;
		color: #333;
	}
	
	.menu-arrow {
		font-size: 18px;
		color: #b8b8b8;
		font-family: monospace;
	}
	
	/* 保存按钮 */
	.save-button-container {
		margin-top: 30px;
	}
	.save-button {
		background-color: #007aff;
		color: white;
		border-radius: 25px;
		font-size: 16px;
	}
</style>