export type Person = {
  nickname: string
  city: string
  memory: string
  color: string
}

export const peopleByRoom: Record<'compound' | 'screening' | 'living', Person[]> = {
  compound: [
    { nickname: '小马达', city: '武汉', memory: '记得大象滑梯的红耳朵', color: '#b95d3f' },
    { nickname: '柚子汽水', city: '西安', memory: '记得夏天的水泥地', color: '#698a63' },
    { nickname: '阿圆', city: '南京', memory: '记得石桌上的西瓜', color: '#557b86' },
    { nickname: '晚风', city: '哈尔滨', memory: '记得晾衣杆球门', color: '#b8834d' },
    { nickname: '小禾', city: '成都', memory: '记得粉笔画', color: '#7d665d' },
  ],
  screening: [
    { nickname: '蓝色星期六', city: '厦门', memory: '还在找那个蓝色主角', color: '#779eb3' },
    { nickname: '北方小孩', city: '沈阳', memory: '记得会说话的车', color: '#a85f50' },
    { nickname: '小满', city: '苏州', memory: '家里有一整套 VCD', color: '#827a5a' },
    { nickname: '遥控器管理员', city: '南昌', memory: '记得沙发缝里的遥控器', color: '#846a80' },
    { nickname: '放学别走', city: '青岛', memory: '记得挂历背面的节目单', color: '#5d7d72' },
  ],
  living: [
    { nickname: '拨号上网的人', city: '福州', memory: '记得第一次连接网络', color: '#b26e4e' },
    { nickname: '小企鹅还没长大', city: '昆明', memory: '记得电脑开机声', color: '#5e8192' },
    { nickname: '网线另一头', city: '合肥', memory: '记得只说了一句你好', color: '#7b8361' },
    { nickname: '号码本', city: '太原', memory: '记得背座机号码', color: '#9e6f75' },
    { nickname: '风里的声音', city: '宁波', memory: '记得对着风扇讲话', color: '#648772' },
    { nickname: '沙发角落', city: '石家庄', memory: '记得生病时看电视', color: '#8f745b' },
  ],
}
