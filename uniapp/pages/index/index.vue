<template>
	<view class="content">
		<map
			id="map"
			class="map-view"
			:longitude="longitude"
			:latitude="latitude"
			:markers="markers"
			
			@markertap="onMarkerTap"
		>
			<cover-view class="create-button-container">
				<cover-view class="create-button" @tap="goToCreatePage">+</cover-view>
			</cover-view>
		</map>

		<EventDetailPanel
			v-if="selectedEvent"
			:event="selectedEvent"
			@close="closeDetailPanel"
		/>
	</view>
</template>

<script>
	// 1. 引入子组件 (保持不变)
	import EventDetailPanel from '@/components/event-detail-panel/event-detail-panel.vue';

	// 2. 【删除】我们不再需要前端的 mockEventsData 了
	// const mockEventsData = [ ... ];

	export default {
		components: {
			EventDetailPanel
		},
		data() {
			return {
				// 地图中心点经纬度 (保持不变)
				longitude: 120.1552,
				latitude: 30.2741,
				
				// 当前被选中的活动，用于传递给详情面板 (保持不变)
				selectedEvent: null,
				
				// 【新增】用于存储从服务器获取的所有活动数据
				eventList: [],
				
				// 用于在地图上渲染的标记点数组 (保持不变)
				markers: []
			}
		},
		// onLoad 只执行一次，适合放获取位置这种一次性操作
		onLoad() {
			this.getUserLocation();
		},
		// onReady 已被 onShow 中的逻辑替代，可以移除
		// onReady() {},
		
		// 3. 【核心修改】使用 onShow 生命周期函数
		// 它在每次页面显示时都会触发，完美满足我们刷新的需求
		onShow() {
			console.log("主页显示，开始从服务器获取最新活动列表...");
			// 每次页面显示，都去调用从服务器获取数据的函数
			this.getEventsFromServer();
		},
		methods: {
			// 4. 【新增】从后端服务器获取活动数据的核心函数
			// 在 pages/index/index.vue 的 methods 中...
			
			// 【已修改】从后端服务器获取活动数据的核心函数
			getEventsFromServer() {
				uni.request({
					url: 'http://192.168.20.1:3000/events',
					method: 'GET',
					success: (res) => {
						console.log("成功从服务器获取到数据:", res.data);
						this.eventList = res.data;
						
						// 【核心修改 #1】
						// 我们现在使用 map 函数的第二个参数 index (数组索引, 是一个数字) 作为 marker 的 id
						this.markers = this.eventList.map((event, index) => {
							return {
								id: index, // 使用数字 index 作为 id
								latitude: event.location.coordinates[1],
								longitude: event.location.coordinates[0],
								iconPath: '/static/event_icon.png',
								width: 35,
								height: 35,
							}
						});
					},
					fail: (err) => {
						console.error("从服务器获取数据失败:", err);
						uni.showToast({
							title: '数据加载失败',
							icon: 'none'
						});
					}
				});
			},
			
			// 【已修改】当用户点击地图上的标记点时
			onMarkerTap(event) {
				const markerId = event.detail.markerId;
				console.log("点击了 Marker，ID 为:", markerId);
				
				// 【核心修改 #2】
				// 因为 marker 的 id 现在就是它在 eventList 数组中的索引
				// 所以我们可以直接通过索引找到对应的活动，更高效！
				this.selectedEvent = this.eventList[markerId];
			},

			// 跳转到创建页 (保持不变)
			goToCreatePage() {
				uni.navigateTo({
					url: '/pages/create-event/create-event'
				});
			},
			
			// 关闭详情面板 (保持不变)
			closeDetailPanel() {
				this.selectedEvent = null;
			},
			
			// 获取用户位置 (保持不变)
			getUserLocation() {
				uni.getLocation({
					type: 'gcj02',
					success: (res) => {
						this.latitude = res.latitude;
						this.longitude = res.longitude;
					}
				});
			}
		}
	}
</script>

<style>
	.page-container {
		width: 100vw;
		height: 100vh;
		/* 【新增】让悬浮按钮可以相对于它定位 */
		position: relative;
	}

	/* 【新增】悬浮按钮的样式 */
	.create-btn {
		position: absolute;
		bottom: 100px; /* 调整位置，避免和详情面板重叠 */
		right: 20px;
		width: 50px;
		height: 50px;
		background-color: #007aff;
		color: white;
		border-radius: 50%;
		display: flex;
		justify-content: center;
		align-items: center;
		font-size: 28px;
		font-weight: bold;
		box-shadow: 0 4px 12px rgba(0,0,0,0.2);
		z-index: 11; /* 确保它在详情面板之上 */
	}
	/* 请将这些样式添加到 pages/index/index.vue 的 <style> 标签中 */
	.content, .map-view {
		width: 100%;
		height: 100vh;
	}
	
	.create-button-container {
		position: absolute;
		bottom: 100px; /* 距离底部 100px */
		right: 30px;  /* 距离右边 30px */
	}
	
	.create-button {
		width: 60px;
		height: 60px;
		background-color: #007aff;
		color: white;
		border-radius: 50%; /* 制作成圆形 */
		display: flex;
		justify-content: center;
		align-items: center;
		font-size: 40px;
		line-height: 60px; /* 垂直居中 "+" 号 */
		box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
	}
</style>