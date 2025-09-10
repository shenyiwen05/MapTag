<template>
	<view class="page-container" v-if="event">
		<view class="event-info-card">
			<text class="title">{{ event.title }}</text>
			<text class="detail">{{ event.detail }}</text>
			<view v-if="event.creator" class="creator-info">
				<image class="avatar" :src="event.creator.avatarUrl || '/static/default_avatar.png'"></image>
				<text>由 {{ event.creator.nickname }} 创建</text>
			</view>
		</view>

		<view class="applicant-section" v-if="isCreator">
			<text class="section-title">申请列表</text>
			<view v-if="event.applicants.length > 0">
				<view class="applicant-card" v-for="applicant in event.applicants" :key="applicant._id">
					<template v-if="applicant.user">
						<view class="user-info">
							<image class="avatar" :src="applicant.user.avatarUrl || '/static/default_avatar.png'"></image>
							<text class="nickname">{{ applicant.user.nickname }}</text>
						</view>
						<view class="actions">
							<template v-if="applicant.status === 'pending'">
								<button class="action-btn approve" @tap="handleApplication(applicant.user._id, 'approve')">同意</button>
								<button class="action-btn reject" @tap="handleApplication(applicant.user._id, 'reject')">拒绝</button>
							</template>
							<text v-else-if="applicant.status === 'approved'" class="status-text approved">已同意</text>
							<text v-else-if="applicant.status === 'rejected'" class="status-text rejected">已拒绝</text>
						</view>
					</template>
				</view>
			</view>
			<view class="empty-tip" v-else>
				还没有人申请
			</view>
		</view>
		
		<view class="participant-section" v-if="isApprovedParticipant">
			<text class="section-title">参与成员 ({{ participantList.length }}人)</text>
			<view class="participant-list">
				<view class="participant-item" v-for="participant in participantList" :key="participant._id">
					<image class="avatar" :src="participant.avatarUrl || '/static/default_avatar.png'"></image>
					<text class="nickname">{{ participant.nickname }}</text>
				</view>
			</view>
		</view>

	</view>
</template>

<script>
	export default {
		data() {
			return {
				eventId: null,
				event: null,
				currentUser: null
			};
		},
		onLoad(options) {
			this.eventId = options.id;
			this.currentUser = getApp().globalData.userInfo;
			this.fetchEventDetail();
		},
		computed: {
			// 判断当前用户是否为创建者
			isCreator() {
				if (!this.currentUser || !this.event || !this.event.creator) return false;
				return this.currentUser._id === this.event.creator._id;
			},
			
			// 【新增】判断当前用户是否为已批准的参与者
			isApprovedParticipant() {
				if (this.isCreator) return true; // 创建者当然也算参与者
				if (!this.currentUser || !this.event || !this.event.applicants) return false;
				
				return this.event.applicants.some(
					app => app.user && app.user._id === this.currentUser._id && app.status === 'approved'
				);
			},
			
			// 【新增】计算出所有参与成员的列表 (创建者 + 已批准的申请人)
			participantList() {
				if (!this.event) return [];
				
				// 1. 先把创建者放进去
				const list = [];
				if (this.event.creator) {
					list.push(this.event.creator);
				}
				
				// 2. 筛选出所有状态为 'approved' 的申请人，并只提取他们的 user 信息
				const approvedApplicants = this.event.applicants
					.filter(app => app.status === 'approved' && app.user)
					.map(app => app.user);
					
				// 3. 将两个数组合并
				return list.concat(approvedApplicants);
			}
		},
		methods: {
			fetchEventDetail() {
				uni.request({
					url: `http://192.168.20.1:3000/events/${this.eventId}`,
					success: (res) => {
						if (res.statusCode === 200) { this.event = res.data; } 
						else { uni.showToast({ title: '活动信息加载失败', icon: 'none' }); }
					}
				});
			},
			handleApplication(applicantId, action) {
				const token = uni.getStorageSync('token');
				uni.request({
					url: `http://192.168.20.1:3000/events/${this.eventId}/applications/handle`,
					method: 'POST',
					header: { 'Authorization': `Bearer ${token}` },
					data: { applicantId, action },
					success: (res) => {
						if (res.statusCode === 200) {
							uni.showToast({ title: '操作成功', icon: 'success' });
							const applicant = this.event.applicants.find(app => app.user._id === applicantId);
							if(applicant) { applicant.status = action === 'approve' ? 'approved' : 'rejected'; }
						} else {
							uni.showToast({ title: res.data.message || '操作失败', icon: 'none' });
						}
					}
				});
			}
		}
	}
</script>

<style scoped>
/* ... page-container, event-info-card, applicant-section 等样式保持不变 ... */
.page-container { padding: 15px; background-color: #f5f5f5; min-height: 100vh; }
.event-info-card { background-color: #fff; padding: 15px; border-radius: 8px; margin-bottom: 20px; }
.title { font-size: 20px; font-weight: bold; display: block; margin-bottom: 10px; }
.detail { font-size: 15px; color: #666; display: block; margin-bottom: 15px; }
.creator-info { display: flex; align-items: center; font-size: 14px; color: #888; }
.applicant-section { background-color: #fff; padding: 15px; border-radius: 8px; }
.section-title { font-size: 18px; font-weight: bold; margin-bottom: 15px; display: block; }
.applicant-card { display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px solid #f0f0f0; }
.applicant-card:last-child { border-bottom: none; }
.user-info { display: flex; align-items: center; }
.avatar { width: 40px; height: 40px; border-radius: 50%; margin-right: 10px; }
.nickname { font-size: 16px; }
.actions { display: flex; gap: 10px; }
.action-btn { font-size: 14px; padding: 4px 12px; margin: 0; line-height: 1.8; }
.approve { background-color: #34c759; color: white; }
.reject { background-color: #ff3b30; color: white; }
.status-text { font-size: 14px; }
.approved { color: #34c759; }
.rejected { color: #ff3b30; }
.empty-tip { text-align: center; color: #999; padding: 20px 0; }

/* 【新增】参与者列表的样式 */
.participant-section {
	background-color: #fff;
	padding: 15px;
	border-radius: 8px;
	margin-top: 20px; /* 和上面的模块拉开距离 */
}
.participant-list {
	display: flex;
	flex-wrap: wrap; /* 允许换行 */
	gap: 15px; /* 成员之间的间距 */
}
.participant-item {
	display: flex;
	flex-direction: column;
	align-items: center;
	width: 60px; /* 固定宽度，方便布局 */
}
.participant-item .avatar {
	width: 50px; /* 头像稍大一些 */
	height: 50px;
	margin-right: 0;
	margin-bottom: 5px;
}
.participant-item .nickname {
	font-size: 12px; /* 昵称小一些 */
	color: #666;
	text-align: center;
	width: 100%;
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
}
</style>