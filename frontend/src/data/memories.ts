export type Memory = {
  id: string
  roomId: 'compound' | 'screening' | 'living'
  objectId: string
  nickname: string
  city: string
  year: string
  content: string
  rememberedCount: number
}

export const memories: Memory[] = [
  {
    id: 'memory-stool-01', roomId: 'screening', objectId: 'small-stool', nickname: '放学别走', city: '青岛', year: '2001 年',
    content: '搬着小板凳坐到最前面，被大人说离电视太近，就一点一点往后挪。等片头曲响起来，所有人都安静了。', rememberedCount: 6,
  },
  {
    id: 'memory-slide-01', roomId: 'compound', objectId: 'elephant-slide', nickname: '小马达', city: '武汉', year: '2001 年夏天',
    content: '我们院里的大象耳朵是红色的。冬天坐上去特别冰，夏天晒得发烫，但每天放学还是要先来滑一遍。', rememberedCount: 8,
  },
  {
    id: 'memory-slide-02', roomId: 'compound', objectId: 'elephant-slide', nickname: '柚子汽水', city: '西安', year: '大概 1999 年',
    content: '滑梯旁边总有一个穿背心的爷爷看着我们。后来大象被刷成了蓝色，我还很不习惯。', rememberedCount: 5,
  },
  {
    id: 'memory-table-01', roomId: 'compound', objectId: 'stone-table', nickname: '阿圆', city: '南京', year: '2002 年',
    content: '石桌上有大人下象棋，小孩就在旁边等着吃西瓜。棋子被我们拿走过好多次，叔叔找得很着急。', rememberedCount: 11,
  },
  {
    id: 'memory-line-01', roomId: 'compound', objectId: 'clothesline', nickname: '晚风', city: '哈尔滨', year: '2000 年左右',
    content: '晾衣杆被我们当成球门，球飞进别人家阳台以后，所有人一起跑。晒被子的时候就不能踢了。', rememberedCount: 6,
  },
  {
    id: 'memory-door-01', roomId: 'compound', objectId: 'unit-door', nickname: '七楼的灯', city: '郑州', year: '2003 年',
    content: '每个单元都有一种不一样的楼道味道。声控灯要跺两下脚才会亮，回家晚了会觉得整栋楼都在听。', rememberedCount: 7,
  },
  {
    id: 'memory-grid-01', roomId: 'compound', objectId: 'chalk-grid', nickname: '小禾', city: '成都', year: '2001 年暑假',
    content: '粉笔盒是从家里偷拿的。跳房子画到第九格的时候，妈妈从楼上喊我回去吃饭。', rememberedCount: 9,
  },
  {
    id: 'memory-crt-01', roomId: 'screening', objectId: 'crt-screen', nickname: '蓝色星期六', city: '厦门', year: '2003 年',
    content: '主角好像是蓝色的，不是日本动画，下午六点左右播。片头曲很快，但我现在一句也哼不出来。', rememberedCount: 14,
  },
  {
    id: 'memory-crt-02', roomId: 'screening', objectId: 'crt-screen', nickname: '北方小孩', city: '沈阳', year: '2002 年冬天',
    content: '我记得一辆会说话的车，还记得电视右上角有一个小台标。每次片尾出现就要去写作业了。', rememberedCount: 9,
  },
  {
    id: 'memory-vcd-01', roomId: 'screening', objectId: 'vcd-box', nickname: '小满', city: '苏州', year: '2000 年左右',
    content: '我家以前有一整套 VCD，塑料盒子上都是划痕。搬家以后就完全找不到了，只记得其中一张是绿色的。', rememberedCount: 12,
  },
  {
    id: 'memory-remote-01', roomId: 'screening', objectId: 'remote', nickname: '遥控器管理员', city: '南昌', year: '2004 年',
    content: '小时候最会做的事情是几个台来回切，直到切到刚好开始的那一秒。遥控器永远藏在沙发缝里。', rememberedCount: 10,
  },
  {
    id: 'memory-list-01', roomId: 'screening', objectId: 'program-list', nickname: '放学别走', city: '青岛', year: '2001 年',
    content: '节目单是妈妈写在挂历背面的。放学路上一直在想今天会播哪一集，书包拉链都没拉好。', rememberedCount: 8,
  },
  {
    id: 'memory-tv-01', roomId: 'living', objectId: 'living-tv', nickname: '橘子灯', city: '长沙', year: '2000 年',
    content: '电视关掉以后会留下一个小白点，大家都说不能马上关电源，要等它自己消失。电视上面一定盖一块布。', rememberedCount: 15,
  },
  {
    id: 'memory-computer-01', roomId: 'living', objectId: 'computer', nickname: '拨号上网的人', city: '福州', year: '2003 年',
    content: '第一次上网根本不知道该干嘛。家里只能一个人上网，上网的时候电话打不进来，那个连接的声音现在还记得。', rememberedCount: 18,
  },
  {
    id: 'memory-computer-02', roomId: 'living', objectId: 'computer', nickname: '小企鹅还没长大', city: '昆明', year: '2004 年暑假',
    content: '觉得电脑开机声特别神圣。玩一个小游戏可以玩一下午，屏幕右下角的时间到了也不想走。', rememberedCount: 16,
  },
  {
    id: 'memory-computer-03', roomId: 'living', objectId: 'computer', nickname: '网线另一头', city: '合肥', year: '2002 年',
    content: '家里的电脑桌上总有一张没拆完的光盘。第一次进聊天室，只打了一句“你好”，然后等了很久。', rememberedCount: 13,
  },
  {
    id: 'memory-phone-01', roomId: 'living', objectId: 'telephone', nickname: '号码本', city: '太原', year: '1999 年',
    content: '背过很多同学家的座机号码，电话线绕在桌腿上。有人打来找爸妈，我会先问一句“你是谁”。', rememberedCount: 7,
  },
  {
    id: 'memory-fan-01', roomId: 'living', objectId: 'fan', nickname: '风里的声音', city: '宁波', year: '2001 年夏天',
    content: '以前会对着风扇讲话，听自己的声音一圈一圈变形。风扇停了以后，房间突然安静得很大。', rememberedCount: 12,
  },
  {
    id: 'memory-sofa-01', roomId: 'living', objectId: 'sofa', nickname: '沙发角落', city: '石家庄', year: '2000 年冬天',
    content: '小时候生病就躺在这里看一整天电视，茶几上有削好的苹果，家里人走来走去但不会催我。', rememberedCount: 9,
  },
  {
    id: 'memory-camera-01', roomId: 'living', objectId: 'camera', nickname: '等闪光的人', city: '杭州', year: '2004 年春节',
    content: '爸爸把相机架在电视柜上，按完倒计时就跑回沙发。照片里，爷爷还在给他腾位置。', rememberedCount: 0,
  },
  {
    id: 'memory-drawer-01', roomId: 'living', objectId: 'desk-drawer', nickname: '抽屉考古队', city: '济南', year: '2005 年',
    content: '电脑桌抽屉里有游戏光盘、空白 CD、旧照片，还有不知道哪个机器留下来的 U 盘。每次打开都像发现一个秘密。', rememberedCount: 10,
  },
]

export const getMemories = (roomId: Memory['roomId'], objectId: string) =>
  memories.filter((memory) => memory.roomId === roomId && memory.objectId === objectId)
