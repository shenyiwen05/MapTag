<template>
	<view class="page-container">
		<view class="tabs">
			<view 
				class="tab-item" 
				:class="{ 'active': activeTab === 'created' }" 
				@tap="switchTab('created')">
				我创建的
			</view>
			<view 
				class="tab-item" 
				:class="{ 'active': activeTab === 'applied' }" 
				@tap="switchTab('applied')">
				我申请的
			</view>
		</view>

		<view class="content">
			<view v-if="activeTab === 'created'" class="activity-list">
				<view class="activity-card" v-for="event in createdEvents" :key="event._id" @tap="goToDetail(event._id, 'creator')">
					<text class="title">{{ event.title }}</text>
					<text class="status-info created">申请人数: {{ event.applicants.length }}</text>
				</view>
                <view v-if="createdEvents.length === 0" class="empty-tip">您还没有创建任何活动</view>
			</view>

			<view v-if="activeTab === 'applied'" class="activity-list">
				<view class="activity-card" v-for="event in appliedEvents" :key="event._id" @tap="goToDetail(event._id, 'applicant')">
					<view class="info-left">
						<text class="title">{{ event.title }}</text>
						<text v-if="event.creator" class="creator">创建者: {{ event.creator.nickname }}</text>
						<text v-else class="creator">创建者: [用户已注销]</text>
					</view>
					<text 
						class="status-info" 
						:class="getApplicationStatus(event).class">
						{{ getApplicationStatus(event).text }}
					</text>
				</view>
                <view v-if="appliedEvents.length === 0" class="empty-tip">您还没有申请任何活动</view>
			</view>
		</view>
	</view>
</template>

<script>
	export default {
		data() {
			return {
				activeTab: 'created',
				createdEvents: [],
				appliedEvents: [],
				currentUser: null
			};
		},
		onShow() {
			// onShow 在页面每次显示时都触发，可以保证数据是比较新的
			this.currentUser = getApp().globalData.userInfo;
			if (this.currentUser) { // 确保用户信息加载后再获取数据
				this.fetchCreatedEvents();
				this.fetchAppliedEvents();
			}
		},
		methods: {
			switchTab(tab) {
				this.activeTab = tab;
			},
			fetchCreatedEvents() {
				const token = uni.getStorageSync('token');
				uni.request({
					url: 'http://192.168.20.1:3000/users/me/created-events',
					method: 'GET',
					header: { 'Authorization': `Bearer ${token}` },
					success: (res) => {
						if (res.statusCode === 200) { this.createdEvents = res.data; }
					}
				});
			},
			fetchAppliedEvents() {
				const token = uni.getStorageSync('token');
				uni.request({
					url: 'http://192.168.20.1:3000/users/me/applied-events',
					method: 'GET',
					header: { 'Authorization': `Bearer ${token}` },
					success: (res) => {
						if (res.statusCode === 200) { this.appliedEvents = res.data; }
					}
				});
			},
			getApplicationStatus(event) {
				if (!this.currentUser) return { text: '未知', class: '' };
				const myApplication = event.applicants.find(app => app.user && app.user._id === this.currentUser._id);
				if (!myApplication) return { text: '状态异常', class: '' };
				switch (myApplication.status) {
					case 'pending': return { text: '申请中', class: 'pending' };
					case 'approved': return { text: '已加入', class: 'approved' };
					case 'rejected': return { text: '被拒绝', class: 'rejected' };
					default: return { text: '未知', class: '' };
				}
			},
			goToDetail(eventId) {
			    // 无论是什么角色，都统一跳转到这个页面
			    // 页面自己会判断该显示什么内容
			    uni.navigateTo({
			        url: `/pages/activity-detail/activity-detail?id=${eventId}`
			    });
			}
		}
	}
</script>

<style scoped>
	.page-container { display: flex; flex-direction: column; height: 100vh; background-color: #f5f5f5; }
	.tabs { display: flex; background-color: #fff; border-bottom: 1px solid #eee; }
	.tab-item { flex: 1; padding: 15px; text-align: center; color: #666; position: relative; }
	.tab-item.active { color: #007aff; font-weight: bold; }
	.tab-item.active::after { content: ''; position: absolute; bottom: 0; left: 50%; transform: translateX(-50%); width: 40%; height: 3px; background-color: #007aff; }
	.content { flex: 1; overflow-y: auto; }
	.activity-list { padding: 15px; }
	.activity-card { background-color: #fff; padding: 15px; border-radius: 8px; margin-bottom: 12px; box-shadow: 0 2px 6px rgba(0,0,0,0.05); display: flex; justify-content: space-between; align-items: center; }
	.info-left { display: flex; flex-direction: column; }
	.title { font-size: 16px; font-weight: bold; margin-bottom: 4px; }
	.creator { font-size: 13px; color: #999; }
	.status-info { font-size: 14px; font-weight: bold; }
	.status-info.created { color: #007aff; }
	.status-info.pending { color: #ff9500; }
	.status-info.approved { color: #34c759; }
	.status-info.rejected { color: #ff3b30; }
	.empty-tip { text-align: center; margin-top: 50px; color: #999; }
</style>