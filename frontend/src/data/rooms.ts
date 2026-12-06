export type RoomId = 'compound' | 'screening' | 'living'

export type RoomObject = {
  id: string
  label: string
  hint: string
  icon: string
}

export type Room = {
  id: RoomId
  title: string
  kicker: string
  description: string
  mapDescription: string
  peopleCount: number
  theme: 'compound' | 'screening' | 'living'
  objects: RoomObject[]
  collective: string[]
  mapLabel: string
}

export const rooms: Record<RoomId, Room> = {
  compound: {
    id: 'compound',
    title: '家属院前',
    kicker: '出去玩',
    description: '树影、粉笔格子，还有一扇总有人进出的单元门。',
    mapDescription: '12 个人也记得这样的院子',
    peopleCount: 12,
    theme: 'compound',
    mapLabel: '院子里',
    objects: [
      { id: 'elephant-slide', label: '水泥大象滑梯', hint: '耳朵是红色的', icon: 'slide' },
      { id: 'stone-table', label: '石桌石凳', hint: '有人在这里下棋', icon: 'table' },
      { id: 'clothesline', label: '晾衣杆', hint: '球门、竹竿和晒被子', icon: 'line' },
      { id: 'unit-door', label: '单元门', hint: '声控灯总是不太灵', icon: 'door' },
      { id: 'chalk-grid', label: '水泥地', hint: '粉笔画还没有被雨冲掉', icon: 'grid' },
    ],
    collective: [
      '夏天晚上，大家搬着小板凳出来乘凉。',
      '小朋友会一直玩到家长从窗口喊名字。',
      '楼下的自行车总是挤在一块儿，找自己的要找很久。',
      '水泥地上画过跳房子，雨一来就要重新画。',
      '大人坐在石桌边聊天或下棋，手边永远有一把蒲扇。',
    ],
  },
  screening: {
    id: 'screening',
    title: '放映厅',
    kicker: '看世界',
    description: '记得蓝色的主角，却想不起它到底叫什么。',
    mapDescription: '23 个人正在想起一部小时候看过的片子',
    peopleCount: 23,
    theme: 'screening',
    mapLabel: '放映中',
    objects: [
      { id: 'crt-screen', label: 'CRT 电视', hint: '那个想不起名字的动画片', icon: 'tv' },
      { id: 'vcd-box', label: 'VCD 盒', hint: '一整套，但后来找不到了', icon: 'disc' },
      { id: 'remote', label: '遥控器', hint: '几个台来回切', icon: 'remote' },
      { id: 'program-list', label: '节目单', hint: '放学后固定等的节目', icon: 'list' },
      { id: 'small-stool', label: '小板凳', hint: '坐得离电视最近的位置', icon: 'chair' },
    ],
    collective: [
      '蓝色主角，下午六点左右播，片头曲很快。',
      '好像有一辆会说话的车，或者是一只会飞的狗。',
      'VCD 片头总会先响一段特别大的音乐。',
      '大家都记得广告很多，但没人记得完整的名字。',
      '大概是 2003 年左右，放学回家书包都没放下。',
    ],
  },
  living: {
    id: 'living',
    title: '老家客厅',
    kicker: '回到家',
    description: '电视的蓝光落在沙发上，米白色的电脑还没有关机。',
    mapDescription: '9 个人正在拼起同一间客厅',
    peopleCount: 9,
    theme: 'living',
    mapLabel: '灯还亮着',
    objects: [
      { id: 'living-tv', label: '电视机', hint: '关掉以后会留下一个小白点', icon: 'tv' },
      { id: 'computer', label: '米白色台式电脑', hint: '第一次上网', icon: 'computer' },
      { id: 'telephone', label: '固定电话', hint: '背过很多座机号码', icon: 'phone' },
      { id: 'fan', label: '电风扇', hint: '对着它讲话，声音会变形', icon: 'fan' },
      { id: 'sofa', label: '布艺沙发', hint: '生病时躺一整天', icon: 'sofa' },
      { id: 'desk-drawer', label: '电脑桌抽屉', hint: '游戏光盘和旧照片', icon: 'drawer' },
    ],
    collective: [
      '一家人一起看电视，晚饭后谁也不急着起身。',
      '第一次家里买电脑，所有人都围在旁边看开机。',
      '趁大人不注意玩小游戏，一玩就是一个下午。',
      '暑假躺在沙发上，电风扇和电视的声音混在一起。',
      '父母在旁边看报纸，电话响的时候总有人抢着接。',
    ],
  },
}

export const roomList = Object.values(rooms)
