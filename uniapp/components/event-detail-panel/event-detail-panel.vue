<template>
	<view class="panel-container" v-if="event">
		<view class="panel-header">
			<text class="event-title">{{ event.title }}</text>
			<view class="close-button" @tap="onClose">×</view>
		</view>
		<view class="creator-info">
			<template v-if="event.creator">
				<image class="avatar" :src="event.creator.avatarUrl || '/static/default_avatar.png'"></image>
				<text class="nickname">{{ event.creator.nickname }}</text>
			</template>
			<template v-else>
				<image class="avatar" src="/static/default_avatar.png"></image>
				<text class="nickname">一位神秘的用户</text>
			</template>
		</view>
		<view class="detail-section">
			<text class="detail-label">活动详情</text>
			<text class="detail-content">{{ event.detail }}</text>
		</view>

		<view class="action-footer">
			<button v-if="isCreator" class="join-button disabled-button" disabled>
				您是创建者
			</button>
			<button v-else-if="applicationStatus === 'approved'" class="join-button disabled-button" disabled>
				已加入
			</button>
            <button v-else-if="applicationStatus === 'pending'" class="join-button disabled-button" disabled>
            	申请审核中
            </button>
            <button v-else-if="applicationStatus === 'rejected'" class="join-button disabled-button" disabled>
            	申请被拒绝
            </button>
			<button v-else class="join-button" @tap="joinEvent">
				申请加入
			</button>
		</view>
	</view>
</template>

<script>
	export default {
		name:"EventDetailPanel",
		props: {
			event: {
				type: Object,
				required: true
			}
		},
		data() {
			return {
				currentUser: null
			};
		},
		created() {
			this.currentUser = getApp().globalData.userInfo;
		},
		computed: {
		    isCreator() {
		        if (!this.currentUser || !this.event || !this.event.creator) {
		            return false;
		        }
		        return this.currentUser._id === this.event.creator._id;
		    },
		
		    // 【重大修改】不再是简单的 isJoined，而是计算申请状态
		    applicationStatus() {
		        if (!this.currentUser || !this.event || !this.event.applicants) {
		            return null; // 返回 null 代表“无任何关系”
		        }
		        const myApplication = this.event.applicants.find(app => app.user && app.user._id === this.currentUser._id);
		
		        if (myApplication) {
		            return myApplication.status; // 返回 'pending', 'approved', 或 'rejected'
		        }
		        return null;
		    }
		},
		methods: {
			onClose() {
				this.$emit('close');
			},
			joinEvent() {
			    const token = uni.getStorageSync('token');
			    const eventId = this.event._id;
			    
			    if (!token || !this.currentUser) {
			        uni.showToast({ title: '请先登录', icon: 'none' });
			        return;
			    }
			    if (!eventId) {
			        uni.showToast({ title: '活动信息错误', icon: 'none' });
			        return;
			    }
			    
			    uni.showLoading({ title: '正在提交申请...' }); // <-- 修改提示文字
			    
			    uni.request({
			        // 【核心修改】将请求地址从 /join 改为 /apply
			        url: `http://192.168.20.1:3000/events/${eventId}/apply`,
			        method: 'POST',
			        header: {
			            'Authorization': `Bearer ${token}`
			        },
			        success: (res) => {
			            if (res.statusCode === 200) {
			                // 【核心修改】更新成功提示，并手动更新前端状态
			                uni.showToast({ title: '申请已提交！', icon: 'success' });
			                
			                // 手动将当前用户添加到申请人列表，并设置状态为 'pending'
			                // 让按钮状态立即更新为“申请中”
			                this.event.applicants.push({
			                    user: this.currentUser,
			                    status: 'pending'
			                });
			                
			            } else {
			                // 后端现在会返回更具体的错误，如“您已提交过申请”
			                uni.showToast({ title: res.data.message || '申请失败', icon: 'none' });
			            }
			        },
			        fail: (err) => {
			            console.error("请求申请活动接口失败:", err);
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
	.panel-container {
		position: fixed;
		bottom: 0;
		left: 0;
		right: 0;
		background-color: white;
		border-top-left-radius: 20px;
		border-top-right-radius: 20px;
		padding: 20px;
		box-shadow: 0 -4px 12px rgba(0, 0, 0, 0.1);
		z-index: 10;
		display: flex;
		flex-direction: column;
		gap: 18px;
	}
	.panel-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
	}
	.event-title {
		font-size: 20px;
		font-weight: bold;
	}
	.close-button {
		font-size: 24px;
		color: #999;
		padding: 5px;
	}
	.creator-info {
		display: flex;
		align-items: center;
		gap: 10px;
	}
	.avatar {
		width: 40px;
		height: 40px;
		border-radius: 50%;
		background-color: #f0f0f0;
	}
	.nickname {
		font-size: 16px;
		color: #333;
	}
	.detail-section {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.detail-label {
		font-size: 14px;
		color: #888;
	}
	.detail-content {
		font-size: 15px;
		color: #555;
		line-height: 1.6;
	}
	.action-footer {
		margin-top: 10px;
	}
	.join-button {
		background-color: #007aff;
		color: white;
		border-radius: 25px;
	}
	.disabled-button {
	    background-color: #c8c7cc;
	    color: #ffffff;
	}
</style>