<template>
	<view class="page-container">
		<map 
			id="location-map"
			class="map-view"
			:longitude="longitude" 
			:latitude="latitude"
			:markers="markers"
			@tap="onMapTap"
		></map>

		<view class="form-section">
			<view class="form-item">
				<input class="form-input" v-model="eventForm.title" placeholder="给活动起个响亮的名字吧" />
			</view>
			<view class="form-item">
				<textarea class="form-textarea" v-model="eventForm.details" placeholder="介绍一下活动的具体内容、时间和注意事项等"></textarea>
			</view>
		</view>
		
		<view class="tip-section">
			<text v-if="!selectedAddress">请在地图上点击，选择活动地点</text>
			<view v-else class="address-display">
				<text class="address-icon">📍</text>
				<text class="address-text">{{ selectedAddress }}</text>
			</view>
		</view>

		<view class="action-section">
			<button class="submit-btn" @tap="submitEvent">确认发布</button>
		</view>
	</view>
</template>

<script>
	export default {
		data() {
			return {
				// 地图中心点的经纬度，默认为一个初始值
				longitude: 120.1552,
				latitude: 30.2741,

				// 用于在地图上显示标记点的数组
				markers: [],
				
				// 用于存放逆地址解析后的地址字符串
				selectedAddress: '',
				
				// 使用一个对象来统一管理表单数据，这是个好习惯
				eventForm: {
					title: '',
					details: '',
					longitude: null,
					latitude: null
				},
				
				// 【重要】这里是你的高德地图Web服务Key
				amapKey: 'faa3e66a1c0a8c1e068d27ba7548c3b8'
			}
		},
		onLoad() {
			// 页面加载时，尝试获取用户当前位置
			this.getUserLocation();
		},
		methods: {
			// 获取用户当前地理位置
			getUserLocation() {
				uni.getLocation({
					type: 'gcj02',
					success: res => {
						this.longitude = res.longitude;
						this.latitude = res.latitude;
					}
				});
			},
			
			// 当用户点击地图时触发
			onMapTap(event) {
				const { latitude, longitude } = event.detail;
				
				// 将获取到的坐标存入 eventForm 对象中
				this.eventForm.longitude = longitude;
				this.eventForm.latitude = latitude;
				
				// 更新地图上的标记点以提供视觉反馈
				this.markers = [{
					id: 1,
					longitude: longitude,
					latitude: latitude,
					iconPath: '/static/location.png', // 确保你的static目录下有这个图标文件
					width: 35,
					height: 35
				}];
				
				// 根据新的坐标进行逆地址解析
				this.reverseGeocode(longitude, latitude);
			},
			
			// 逆地址解析，将坐标转换为人类可读的地址
			reverseGeocode(lon, lat) {
				this.selectedAddress = "正在解析地址...";
				
				uni.request({
					url: 'https://restapi.amap.com/v3/geocode/regeo',
					data: {
						key: this.amapKey,
						location: `${lon},${lat}`
					},
					success: (res) => {
						if (res.data && res.data.regeocode) {
							this.selectedAddress = res.data.regeocode.formatted_address;
						} else {
							this.selectedAddress = `地址解析失败: ${res.data.info || '未知错误'}`;
						}
					},
					fail: (err) => {
						this.selectedAddress = "地址解析失败，请检查网络";
					}
				});
			},
			
			// 【已修正】提交事件的函数
			// 请将下面这个函数，完整地粘贴到 methods 的花括号内
			
// 在 pages/create-event/create-event.vue 的 methods 中
// 请用下面的代码替换你原来的 submitEvent 函数

async submitEvent() {
  // --- 【核心修改 #1】获取当前登录的用户信息 ---
  // getApp().globalData.userInfo 是我们在 App.vue 中存好的全局用户信息
  const currentUser = getApp().globalData.userInfo;

  // 如果因为某种原因没获取到用户信息（比如网络问题登录失败），则不允许发布
  if (!currentUser) {
    uni.showToast({
      title: '请先完成登录',
      icon: 'none'
    });
    return;
  }

  // --- 数据验证 (保持不变) ---
  if (!this.eventForm.title || !this.eventForm.longitude) {
    uni.showToast({
      title: '请填写活动标题和选择地点',
      icon: 'none'
    });
    return;
  }

  // --- 组装要发送的数据 ---
  const eventData = {
    title: this.eventForm.title,
    detail: this.eventForm.details,
    location: {
      type: 'Point',
      coordinates: [this.eventForm.longitude, this.eventForm.latitude]
    },
    // --- 【核心修改 #2】将当前用户的 _id 作为 creator 字段一并发送 ---
    creator: currentUser._id
  };

  console.log('准备发送到后端的数据 (包含creator):', eventData);
  
  uni.showLoading({ title: '发布中...' });

  // --- 网络请求部分 (保持不变) ---
  uni.request({
    url: 'http://192.168.20.1:3000/events',
    method: 'POST',
    data: eventData,
    success: (res) => {
      if (res.statusCode === 201) {
        console.log('后端成功创建活动:', res.data);
        uni.showToast({ title: '发布成功！', icon: 'success', duration: 2000 });
        setTimeout(() => { uni.navigateBack(); }, 2000);
      } else {
         console.error('后端返回错误:', res);
         uni.showToast({ title: '发布失败', icon: 'none' });
      }
    },
    fail: (err) => {
      console.error('请求失败:', err);
      uni.showToast({ title: '发布失败，请检查网络或后端服务', icon: 'none' });
    },
    complete: () => {
      uni.hideLoading();
    }
  });
}
		}
	}
</script>

<style>
	.page-container {
		position: relative;
		width: 100vw;
		height: 100vh;
	}

	.map-view {
		width: 100%;
		height: 100%;
	}

	.form-section {
		position: absolute;
		top: 20px;
		left: 15px;
		right: 15px;
		background-color: rgba(255, 255, 255, 0.95);
		border-radius: 12px;
		padding: 15px;
		box-shadow: 0 4px 12px rgba(0,0,0,0.1);
		z-index: 10;
	}
	.form-item {
		margin-bottom: 10px;
	}
	.form-item:last-child {
		margin-bottom: 0;
	}
	.form-input {
		background-color: #f5f5f5;
		padding: 12px;
		border-radius: 8px;
		font-size: 15px;
	}
	.form-textarea {
		background-color: #f5f5f5;
		padding: 12px;
		border-radius: 8px;
		width: 100%;
		height: 60px;
		box-sizing: border-box;
		font-size: 15px;
	}
	
	.tip-section {
		position: absolute;
		top: 180px;
		left: 15px;
		right: 15px;
		text-align: center;
		background-color: rgba(0, 0, 0, 0.6);
		color: white;
		padding: 8px 12px;
		border-radius: 8px;
		font-size: 13px;
		z-index: 9;
		display: flex;
		align-items: center;
		justify-content: center;
		min-height: 20px; /* 防止内容切换时跳动 */
	}
	.address-display {
		display: flex;
		align-items: center;
		text-align: left;
	}
	.address-icon {
		margin-right: 8px;
		font-size: 16px;
	}
	.address-text {
		font-size: 14px;
	}

	.action-section {
		position: absolute;
		bottom: 0;
		left: 0;
		right: 0;
		background-color: #ffffff;
		padding: 15px;
		padding-bottom: calc(15px + constant(safe-area-inset-bottom));
		padding-bottom: calc(15px + env(safe-area-inset-bottom));
		border-top: 1px solid #f0f0f0;
		z-index: 10;
	}
	.submit-btn {
		background-color: #007aff;
		color: white;
		border-radius: 25px;
	}
</style>