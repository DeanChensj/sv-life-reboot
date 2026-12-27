import type { GameEvent, GameState } from '../../types';
import { getLevelScaledTC, isTemporaryOrStudentHousing, gameRandom, addImpact } from './helpers';
import { SCHOOL_PROFILES } from '../schoolProfiles';

const easyLuckBonus = (s: GameState): number => (s.difficulty_title === '简单难度' ? 10 : 0);
const keepPermanentVisa = (s: GameState, fallback: GameState['visa']): GameState['visa'] =>
  (s.visa === '公民' || s.visa === '绿卡') ? s.visa : fallback;

const ALEX_NPC = {
  name: 'Alex 博士',
  role: 'friend' as const,
  status: 'ally' as const,
  note: 'CS 顶校实验室结识的 AI 天才校友',
};

const SAM_NPC = {
  name: '极客 Sam',
  role: 'co_founder' as const,
  status: 'ally' as const,
  note: '黑客松结识的硬核全栈战友',
};

export const initializationEvents: Record<string, GameEvent> = {
  'choose_trait': {
    id: 'choose_trait',
    title: '【天赋抉择】投胎十字路口与先天基因',
    description: '选定宏观周期难度与先天特质，下一步直接选出身背景、空降硅谷！',
    choices: [
      {
        text: '【隐藏款 SSR·原生美籍】湾区二代，生在终点线！持有美国护照，自带 $15w 留学专款，终身免除 H1B 抽签与 PERM 排期。',
        reqBadge: '8% 概率开局刷出',
        hideIfUnavailable: true,
        condition: (s) => !!s.is_ssr_unlocked,
        effect: (s) => ({
          trait_title: '原生美籍',
          visa: '公民',
          gc_progress: 5,
          gc_stage: 'approved',
          cash: Math.max(15, (s.cash || 0)),
          network: 25,
          luck: Math.min(99, s.luck + easyLuckBonus(s)),
          charm: Math.min((s.max_charm || 25), s.charm + 6),
          win_threshold: 500,
          housing_name: '加州湾区老宅'
        }),
        nextEventId: 'choose_school',
      },
      {
        text: '【卷王之王】天生做题家，算法天赋极高，拥有极强的抗压耐受力，大厂内卷与跳槽如鱼得水。',
        effect: (s) => ({
          trait_title: '卷王之王',
          leetcode: s.leetcode + 35,
          health: Math.max(90, s.health - 8),
          network: 15,
          luck: Math.min(99, s.luck + easyLuckBonus(s)),
          win_threshold: 500,
        }),
        nextEventId: 'choose_school',
      },
      {
        text: '【湾区海王】精通高端局社交，人脉广且极善拿捏人心，但社交开销高昂且不善算法。',
        effect: (s) => ({
          trait_title: '湾区海王',
          max_charm: (s.max_charm || 25) + 5,
          charm: Math.min((s.max_charm || 25) + 5, s.charm + 8),
          network: 20,
          luck: Math.min(99, s.luck + easyLuckBonus(s)),
          cash: Math.max(0.5, s.cash - 1.5),
          leetcode: Math.max(0, s.leetcode - 10),
          win_threshold: 500,
        }),
        nextEventId: 'choose_school',
      },
      {
        text: '【家里有矿】家里直接在湾区给你准备了买房首付，人脉背景深厚。',
        effect: (s) => ({
          trait_title: '家里有矿',
          cash: s.cash + 50,
          network: 25,
          luck: Math.min(99, s.luck + easyLuckBonus(s)),
          leetcode: Math.max(0, s.leetcode - 15),
          health: s.health - 15,
          win_threshold: 500,
        }),
        nextEventId: 'choose_school',
      },
      {
        text: '【天选之子】玄学护体，总能在关键时刻化险为夷，气运爆发。',
        effect: (s) => ({
          trait_title: '天选之子',
          luck: Math.min(99, Math.max(s.luck + 18, 52) + easyLuckBonus(s)),
          network: 15,
          leetcode: Math.max(0, s.leetcode - 5),
          charm: Math.min(s.max_charm ?? 25, s.charm + 5),
          win_threshold: 500,
        }),
        nextEventId: 'choose_school',
      },
      {
        text: '【小镇做题家】毫无波澜的普通面板，纯凭实力打拼。',
        effect: (s) => ({
          trait_title: '小镇做题家',
          leetcode: s.leetcode + 10,
          luck: Math.min(99, s.luck + 3 + easyLuckBonus(s)),
          network: 12,
          win_threshold: 500,
        }),
        nextEventId: 'choose_school',
      }
    ]
  },

  'choose_school': {
    id: 'choose_school',
    title: '【出身与学历】跳过校园，直奔硅谷求职季',
    description: '跳过漫长的校园日常！选定你的学历与出发起点，直接携带毕业面板踏入职场（或求职战场）：',
    choices: [
      {
        text: SCHOOL_PROFILES.cmu.choiceText,
        costBadge: `花费 $${SCHOOL_PROFILES.cmu.tuition}w`,
        condition: (s) => s.cash >= SCHOOL_PROFILES.cmu.tuition,
        effect: (s) => ({
          cash: Math.max(0, s.cash - SCHOOL_PROFILES.cmu.tuition),
          visa: keepPermanentVisa(s, 'OPT (实习)'),
          has_us_degree: true,
          school: 'cmu',
          age: 22,
          leetcode: Math.min(100, s.leetcode + 22),
          impact: addImpact(s, 5),
          network: Math.min(100, (s.network || 10) + 10),
          health: Math.max(0, s.health + (SCHOOL_PROFILES.cmu.healthDelta || 0)),
          housing_name: SCHOOL_PROFILES.cmu.defaultHousing,
          npcs: { ...(s.npcs || {}), alex: ALEX_NPC },
          story_flags: { ...(s.story_flags || {}), met_alex: true, alex_meet_year: s.year },
          message: '你从北美 CS Top 4 毕业，激活 OPT 直奔硅谷秋招！你在实验室结识的 AI 天才校友 Alex 约定未来一起搞大事。',
        }),
        nextEventId: 'job_hunt',
      },
      {
        text: SCHOOL_PROFILES.ucb.choiceText,
        costBadge: `花费 $${SCHOOL_PROFILES.ucb.tuition}w`,
        condition: (s) => s.cash >= SCHOOL_PROFILES.ucb.tuition,
        effect: (s) => ({
          cash: Math.max(0, s.cash - SCHOOL_PROFILES.ucb.tuition),
          visa: keepPermanentVisa(s, 'OPT (实习)'),
          has_us_degree: true,
          school: 'ucb',
          age: 22,
          leetcode: Math.min(100, s.leetcode + 18),
          network: Math.min(100, (s.network || 10) + 12),
          housing_name: SCHOOL_PROFILES.ucb.defaultHousing,
          npcs: { ...(s.npcs || {}), alex: ALEX_NPC },
          story_flags: { ...(s.story_flags || {}), met_alex: true, alex_meet_year: s.year },
          message: '你从全美 CS Top 30 理工强校毕业，带着扎实的工程功底与庞大校友网络踏入硅谷求职季！',
        }),
        nextEventId: 'job_hunt',
      },
      {
        text: SCHOOL_PROFILES.state.choiceText,
        costBadge: `花费 $${SCHOOL_PROFILES.state.tuition}w (美籍/绿卡 $${SCHOOL_PROFILES.state.inStateTuition}w)`,
        condition: (s) => s.cash >= ((s.visa === '公民' || s.visa === '绿卡') ? (SCHOOL_PROFILES.state.inStateTuition || 4) : SCHOOL_PROFILES.state.tuition),
        effect: (s) => {
          const cost = (s.visa === '公民' || s.visa === '绿卡') ? (SCHOOL_PROFILES.state.inStateTuition || 4) : SCHOOL_PROFILES.state.tuition;
          return {
            cash: Math.max(0, s.cash - cost),
            visa: keepPermanentVisa(s, 'OPT (实习)'),
            has_us_degree: true,
            school: 'state',
            age: 22,
            leetcode: Math.min(100, s.leetcode + 14),
            charm: Math.min(s.max_charm ?? 25, s.charm + (SCHOOL_PROFILES.state.charmBonus || 0)),
            network: Math.min(100, (s.network || 10) + 14),
            housing_name: SCHOOL_PROFILES.state.defaultHousing,
            npcs: { ...(s.npcs || {}), sam: SAM_NPC },
            story_flags: { ...(s.story_flags || {}), met_sam: true },
            message: '你从湾区州立高校毕业，凭地利优势与黑客松结识的极客 Sam，直接开启硅谷求职！',
          };
        },
        nextEventId: 'job_hunt',
      },
      {
        text: '【北美 CS 全奖 PhD】学术大牛免学费直博毕业，手握顶会论文与学术光环冲击 AI Lab / 大厂 L4+',
        costBadge: '全奖 stipend +$4w',
        effect: (s) => ({
          cash: s.cash + 4,
          visa: keepPermanentVisa(s, 'OPT (实习)'),
          is_phd: true,
          has_us_degree: true,
          school: 'cmu',
          age: 26,
          leetcode: Math.min(100, s.leetcode + 30),
          impact: addImpact(s, 22),
          network: Math.min(100, (s.network || 10) + 12),
          health: Math.max(0, s.health - 12),
          housing_name: '美国 博士实验室',
          npcs: { ...(s.npcs || {}), alex: ALEX_NPC },
          story_flags: { ...(s.story_flags || {}), met_alex: true, alex_meet_year: s.year },
          message: '历经四年学术攻坚，你顺利拿到 CS 全奖 PhD 学位与顶会论文战果，直接进入高阶博士求职分层！',
        }),
        nextEventId: 'phd_job_hunt',
      },
      {
        text: '【陆本 985 + 北美 CS 硕士】性价比赴美路线，刷题功底扎实直奔硅谷秋招',
        costBadge: '学费 $5w',
        condition: (s) => s.cash >= 5,
        effect: (s) => ({
          cash: Math.max(0, s.cash - 5),
          visa: keepPermanentVisa(s, 'OPT (实习)'),
          is_master: true,
          has_us_degree: true,
          school: 'state',
          age: 24,
          leetcode: Math.min(100, s.leetcode + 24),
          network: Math.min(100, (s.network || 10) + 8),
          health: Math.max(0, s.health - 5),
          housing_name: '美硕 校外公寓',
          npcs: { ...(s.npcs || {}), sam: SAM_NPC },
          story_flags: { ...(s.story_flags || {}), met_sam: true },
          message: '你带着国内 985 数理底子完成北美 CS 硕士毕业，刷题手感火热，激活 OPT 直奔硅谷秋招！',
        }),
        nextEventId: 'job_hunt',
      },
      {
        text: '【非科班 · 半路转码逆袭】生化/商科/文科自学+手搓项目，直接迎战首轮海投 (硬开局)',
        costBadge: '培训/尾费 $3w',
        effect: (s) => ({
          cash: Math.max(0, s.cash - 3),
          visa: keepPermanentVisa(s, 'OPT (实习)'),
          has_us_degree: true,
          age: 23,
          leetcode: Math.min(100, s.leetcode + 24),
          charm: Math.min(s.max_charm ?? 25, s.charm + 2),
          health: Math.max(0, s.health - 8),
          housing_name: '美大U 校内宿舍',
          story_flags: {
            ...(s.story_flags || {}),
            non_cs_background: true,
            zhuanma_origin: 'us',
            zhuanma_method: 'self',
            zhuanma_prep_style: 'solid_project',
          },
          message: '你熬过了跨专业自学与手搓全栈项目的地狱备战期，非科班简历正式出炉，迎战第一轮海投！',
        }),
        nextEventId: 'zhuanma_apply',
      },
      {
        text: '【国内 985/211 · 国内大厂起步】先卷国内一线大厂攒钱，后续读硕或 L1 跨国曲线赴美',
        costBadge: '花费 $2w',
        effect: (s) => ({
          cash: Math.max(0, s.cash - 2) + 2.5,
          school: 'cn',
          age: 22,
          leetcode: Math.min(100, s.leetcode + 18),
          tc: 8,
          company: 'cn_big_tech',
          job_type: 'cn_tech',
          level: '国内研发',
          visa: keepPermanentVisa(s, '无'),
          laid_off: false,
          housing_name: '国内 厂区单间',
          npcs: { ...(s.npcs || {}), sam: SAM_NPC },
          story_flags: { ...(s.story_flags || {}), met_sam: true },
          message: '你从国内 985/211 毕业并直接入职国内一线互联网大厂，边拿高薪攒钱边规划赴美路径！',
        }),
        nextEventId: 'cn_work',
      },
    ]
  },

  'zhuanma_apply': {
    id: 'zhuanma_apply',
    title: '【转码首战】海投狂潮与 Onsite 车轮战',
    description: '非科班简历、无实习、年龄还比应届生大——你顶着 HR 的挑剔目光，开始了地狱级的海投与 Onsite 车轮战。能不能上岸，就看这一搏了。',
    choices: [
      {
        text: '【背水一战 · 疯狂海投 + 全力 Onsite】赌上一切拿下人生第一个 SWE offer',
        effect: (s) => {
          const attempts = Number(s.story_flags?.zhuanma_attempts || 0);
          const methodBonus = s.story_flags?.zhuanma_method === 'self' ? 0.03 : 0;
          const ageMalus = s.age >= 35 ? Math.min(0.18, (s.age - 35) * 0.015) : 0;
          const prepBonus = s.story_flags?.zhuanma_prep_style === 'solid_project' ? 0.06
            : (s.story_flags?.zhuanma_prep_style === 'mock_buddy' ? 0.05
            : (s.story_flags?.zhuanma_prep_style === 'crossover_project' ? 0.05
            : (s.story_flags?.zhuanma_prep_style === 'packaged_resume' ? 0.03 : 0)));
          const majorBonus = s.story_flags?.zhuanma_major === 'hard_engineering' ? 0.03 : 0;
          const prob = Math.max(0.08, Math.min(0.65, 0.12 + (s.leetcode / 320) + ((s.luck || 20) / 500) + methodBonus + prepBonus + majorBonus - ageMalus));
          if (gameRandom() < prob) {
            const lvl = s.is_phd ? 'L4' : 'L3';
            return {
              job_type: 'startup',
              company: 'startup',
              level: lvl,
              tc: getLevelScaledTC(16, lvl),
              laid_off: false,
              story_flags: { ...(s.story_flags || {}), zhuanma_landed: true },
              message: `【上岸！非科班逆袭成功】历经数十场 Onsite 车轮战，你终于拿到了人生第一个 SWE offer (定级 ${lvl})！非科班的你，正式踏进了梦寐以求的码农大军！`,
            };
          }
          return {
            health: Math.max(0, s.health - 6),
            story_flags: { ...(s.story_flags || {}), zhuanma_attempts: attempts + 1 },
            message: '【全军覆没】几十份简历石沉大海，少数几场 Onsite 也惨遭挂经。非科班的门槛比想象中更高，你有些心力交瘁……',
          };
        },
        nextEventId: (s) => s.story_flags?.zhuanma_landed
          ? (isTemporaryOrStudentHousing(s) ? 'choose_housing' : 'sv_daily_life')
          : 'zhuanma_setback',
      },
      {
        text: '【稳健求生 · 传统企业 IT 部门 / 银行零售系统】门槛友好、稳定性好、WLB 极佳 (年薪 $18w)',
        effect: (s) => {
          const attempts = Number(s.story_flags?.zhuanma_attempts || 0);
          const prepBonus = s.story_flags?.zhuanma_prep_style ? 0.05 : 0;
          const prob = Math.max(0.20, Math.min(0.85, 0.28 + (s.leetcode / 240) + ((s.luck || 20) / 400) + prepBonus));
          if (gameRandom() < prob) {
            const lvl = s.is_phd ? 'L4' : 'L3';
            return {
              job_type: 'big_tech',
              company: 'cisco',
              level: lvl,
              tc: getLevelScaledTC(18, lvl),
              laid_off: false,
              health: Math.min(100, s.health + 6),
              story_flags: { ...(s.story_flags || {}), zhuanma_landed: true },
              message: `【稳健上岸传统 IT！】凭借扎实的应用开发与出色的稳定性，你顺利拿下了传统科技企业的 IT 研发部门 Offer (定级 ${lvl} · 年薪 $${getLevelScaledTC(18, lvl)}w)！WLB 极佳且稳稳保住了身份！`,
            };
          }
          return {
            health: Math.max(0, s.health - 5),
            story_flags: { ...(s.story_flags || {}), zhuanma_attempts: attempts + 1 },
            message: '【竞争白热化】今年传统企业的 IT 部门也涌入了大量转码竞争者，由于 HC 缩减未能拿到录用。',
          };
        },
        nextEventId: (s) => s.story_flags?.zhuanma_landed
          ? (isTemporaryOrStudentHousing(s) ? 'choose_housing' : 'sv_daily_life')
          : 'zhuanma_setback',
      },
      {
        text: '【签约 ICC 外包挂靠 · 曲线救国先保身份】签约 ICC 挂靠, 进合宿单间, 边搬砖边刷题跳槽 (花费 $1w)',
        condition: (s) => s.cash >= 1,
        effect: (s) => ({
          visa: keepPermanentVisa(s, 'OPT (实习)'),
          cash: Math.max(0, s.cash - 1),
          tc: 6,
          company: 'icc',
          job_type: 'startup',
          level: 'L3',
          laid_off: false,
          rent: 1,
          has_housing: true,
          housing_name: 'ICC 挂靠合宿单间',
          story_flags: { ...(s.story_flags || {}), zhuanma_landed: true },
          message: '【签约 ICC 挂靠】在残酷的求职季中，你签约了印裔 ICC 外包公司作为跳板，住进外包合宿单间等待派遣，同时暗中疯狂刷题备战跳槽大厂！',
        }),
        nextEventId: 'icc_work',
      },
    ],
  },

  'zhuanma_setback': {
    id: 'zhuanma_setback',
    title: '【转码受挫】再搏一次还是认清现实',
    description: '第一轮全挂了。要不要再花一年沉淀技术、明年再战?还是承认自己不适合、及时止损?',
    choices: [
      {
        text: '【再刷一年题，明年再战】沉淀技术、打磨项目，东山再起 (age +1)',
        condition: (s) => Number(s.story_flags?.zhuanma_attempts || 0) < 3 && s.health > 15,
        effect: (s) => ({
          leetcode: Math.min(100, s.leetcode + 10),
          health: Math.max(0, s.health - 5),
          cash: Math.max(0, s.cash - 2),
          age: s.age + 1,
          message: '你把挂经一场场复盘，系统设计与算法又精进了一大截，憋着一口气准备明年卷土重来！',
        }),
        nextEventId: 'zhuanma_apply',
      },
      {
        text: '【认清现实，退出转码】耗尽了积蓄与心气，你决定止损，告别这场逆袭梦',
        condition: (_s) => true,
        effect: (s) => ({
          status: 'game_over',
          story_flags: { ...(s.story_flags || {}), zhuanma_washout: true },
          message: '几轮下来积蓄见底、心气耗尽，你最终承认转码这条路太难了。你带着遗憾退出了这场逆袭——但重开的机会永远都在。',
        }),
        nextEventId: 'end',
      },
    ],
  },

  'cn_work': {
    id: 'cn_work',
    title: '【国内大厂】新人起步与 996 体验期',
    description: '你在国内一线互联网大厂入职。每天早 10 晚 10 挤地铁、写业务需求、参与大促压测。扣除北上深高额房租、五险一金与日常税费开销，你正全力攒下赴美的第一桶金。',
    choices: [
      {
        text: '【996 拼命攒钱】高强度加班与硬核业务落地 (耗时 1 年，净攒 $2.5w)',
        effect: (s) => ({
          health: Math.max(15, s.health - 15),
          cash: s.cash + 2.5,
          age: s.age + 1,
          year: s.year + 1,
          leetcode: s.leetcode + 12,
          company: 'cn_big_tech',
          job_type: 'cn_tech',
          level: '初级研发',
          visa: keepPermanentVisa(s, '无'),
          message: '在 996 的高强度磨砺下，扣除房租和税费后你攒下了 $2.5w 留学专款！但也感受到了身心疲惫。'
        }),
        nextEventId: 'cn_work_mid',
      },
      {
        text: '【白天打工，周末备考】平衡作息，死磕托福/GRE 与算法 (耗时 1 年，净攒 $1.8w)',
        effect: (s) => ({
          health: Math.max(20, s.health - 8),
          cash: s.cash + 1.8,
          age: s.age + 1,
          year: s.year + 1,
          leetcode: s.leetcode + 18,
          charm: Math.min(s.max_charm ?? 25, (s.charm || 10) + 1),
          company: 'cn_big_tech',
          job_type: 'cn_tech',
          level: '初级研发',
          visa: keepPermanentVisa(s, '无'),
          message: '你拒绝了无效加班，利用周末在图书馆死磕托福和 LeetCode，为赴美申请打下了扎实功底！'
        }),
        nextEventId: 'cn_work_mid',
      },
      {
        text: '【申请美硕直奔硅谷】拿着积蓄赴美速通 CS 硕士，毕业直接参加硅谷秋招',
        costBadge: '花费 $5w',
        condition: (s) => s.cash >= 5,
        effect: (s) => ({
          cash: s.cash - 5,
          visa: keepPermanentVisa(s, 'OPT (实习)'),
          company: undefined,
          job_type: undefined,
          level: undefined,
          tc: 0,
          school: 'state',
          has_us_degree: true,
          is_master: true,
          leetcode: Math.min(100, s.leetcode + 10),
          age: s.age + 2,
          year: s.year + 2,
          housing_name: '美硕 校外公寓',
          message: '拿着打工攒下的第一桶金，你两年速通北美 CS 硕士毕业，激活 OPT 直接踏上硅谷求职战场！'
        }),
        nextEventId: 'job_hunt',
      },
      {
        text: '【跨海直投 / 驻外调动】凭硬核技术与论文申请赴美/外派 (需算法 >= 50)',
        condition: (s) => s.leetcode >= 50,
        effect: (s) => ({
          visa: keepPermanentVisa(s, 'L1 (外派)'),
          tc: 30,
          company: 'google',
          job_type: 'big_tech',
          level: 'L4',
          laid_off: false,
          cash: s.cash + 5,
          age: s.age + 1,
          year: s.year + 1,
          message: (s.visa === '公民' || s.visa === '绿卡')
            ? '凭美籍/绿卡身份优势，你免受签证束缚直接飞赴硅谷入职 Google (定级 L4 · 年薪 $30w)！'
            : '陆本硬核算法发威！你拿到了外派 Offer，以 L1 身份入职海外分公司并调动回湾区总部 (定级 L4 · 年薪 $30w)！'
        }),
        nextEventId: (s) => (isTemporaryOrStudentHousing(s) ? 'choose_housing' : 'sv_daily_life'),
      }
    ]
  },

  'cn_work_mid': {
    id: 'cn_work_mid',
    title: '【国内发展】晋升答辩与降本增效潮',
    description: '你在大厂已工作数年，代码能力与业务理解日臻成熟。面对互联网行业的降本增效与职场竞争，你面临着关键的人生路线选择：',
    choices: [
      {
        text: '【冲击 P7 核心研发晋升】带团队攻坚高并发大模型业务 (耗时 2 年，净攒 $7w)',
        effect: (s) => ({
          health: Math.max(10, s.health - 15),
          cash: s.cash + 7,
          age: s.age + 2,
          year: s.year + 2,
          leetcode: s.leetcode + 15,
          company: 'cn_big_tech',
          job_type: 'cn_tech',
          level: '资深研发/Tech Lead',
          last_promo_age: s.age + 2,
          message: '晋升答辩顺利通过！你成功晋升资深研发并拿到丰厚年终奖与股票，两年扣税和生活开销后净攒下 $7w 储蓄！'
        }),
        nextEventId: 'cn_work_late',
      },
      {
        text: '【大厂业务优化：拿 N+3 大礼包润美】主动拿赔偿赴美读硕毕业，直奔硅谷秋招 (获 $5w 赔偿)',
        effect: (s) => ({
          cash: s.cash + 5,
          health: Math.min(100, s.health + 15),
          visa: keepPermanentVisa(s, 'OPT (实习)'),
          company: undefined,
          job_type: undefined,
          level: undefined,
          tc: 0,
          school: 'state',
          has_us_degree: true,
          is_master: true,
          leetcode: Math.min(100, s.leetcode + 10),
          age: s.age + 2,
          year: s.year + 2,
          housing_name: '美硕 校外公寓',
          message: '趁着部门业务线调整，你果断拿了 N+3 丰厚大礼包 (+$5w)！顺利完成北美 CS 硕士并激活 OPT 直奔硅谷求职！'
        }),
        nextEventId: 'job_hunt',
      },
      {
        text: '【全款申请美硕润美】手握积蓄完成北美 CS 硕士，直接冲击硅谷秋招',
        costBadge: '花费 $5w',
        condition: (s) => s.cash >= 5,
        effect: (s) => ({
          cash: s.cash - 5,
          visa: keepPermanentVisa(s, 'OPT (实习)'),
          company: undefined,
          job_type: undefined,
          level: undefined,
          tc: 0,
          school: 'state',
          has_us_degree: true,
          is_master: true,
          leetcode: Math.min(100, s.leetcode + 10),
          age: s.age + 2,
          year: s.year + 2,
          housing_name: '美硕 校外公寓',
          message: '拿着国内大厂积累的工程经验与积蓄，你顺利完成 CS 硕士毕业并激活 OPT，直奔硅谷秋招！'
        }),
        nextEventId: 'job_hunt',
      },
      {
        text: '【跨国 L1 调动申请】凭借资深大厂背景申请硅谷总部岗位',
        reqBadge: '需算法 >= 60',
        condition: (s) => s.leetcode >= 60,
        effect: (s) => ({
          visa: keepPermanentVisa(s, 'L1 (外派)'),
          tc: 35,
          company: 'google',
          job_type: 'big_tech',
          level: 'L4',
          laid_off: false,
          cash: s.cash + 6,
          age: s.age + 1,
          year: s.year + 1,
          message: '凭借扎实的系统工程经历，你成功通过跨国调动面试，以 L1 身份直接调往硅谷总部 (年薪 $35w L4)！'
        }),
        nextEventId: (s) => (isTemporaryOrStudentHousing(s) ? 'choose_housing' : 'sv_daily_life')
      }
    ]
  },

  'cn_work_late': {
    id: 'cn_work_late',
    title: '【国内成熟】35 岁分水岭与终极出路',
    description: '年近三十，你在国内已是资深技术骨干。面对 35 岁职场分水岭与全球 AI 浪潮，你必须敲定人生的下半场：',
    choices: [
      {
        text: '【带资大龄留学赴美】作为资深架构师赴美速通美硕，降维打击硅谷秋招',
        costBadge: '花费 $5w',
        condition: (s) => s.cash >= 5,
        effect: (s) => ({
          cash: s.cash - 5,
          visa: keepPermanentVisa(s, 'OPT (实习)'),
          company: undefined,
          job_type: undefined,
          level: undefined,
          tc: 0,
          school: 'state',
          has_us_degree: true,
          is_master: true,
          leetcode: Math.min(100, s.leetcode + 15),
          age: s.age + 2,
          year: s.year + 2,
          housing_name: '美硕 校外公寓',
          message: '带着积蓄与大厂资深架构经验，你顺利拿到北美 CS 硕士学位并激活 OPT，降维打击硅谷求职市场！'
        }),
        nextEventId: 'job_hunt',
      },
      {
        text: '【跨国总监/资深调动】以 Staff/L5 资历直调加州总部 (年薪 $45w, 耗时 1 年)',
        condition: (s) => s.leetcode >= 70,
        effect: (s) => ({
          visa: keepPermanentVisa(s, 'L1 (外派)'),
          tc: 45,
          company: 'google',
          job_type: 'big_tech',
          level: 'L5 (Senior)',
          laid_off: false,
          cash: s.cash + 10,
          age: s.age + 1,
          year: s.year + 1,
          message: '你以资深架构师身份完成了跨国技术转移，以 L5 Senior SDE 入驻湾区总部 (年薪 $45w)！'
        }),
        nextEventId: (s) => (isTemporaryOrStudentHousing(s) ? 'choose_housing' : 'sv_daily_life')
      },
      {
        text: '【国内 AI 初创合伙人】担任国内知名 AI 独角兽 CTO / 联合创始人 (转为创业线)',
        effect: (s) => ({
          cash: s.cash + 12,
          tc: 15,
          job_type: 'startup_founder',
          founder_stage: 'series_a',
          company_valuation: 2000,
          company: 'AI 独角兽 (国内)',
          level: 'CTO & Co-Founder',
          last_promo_age: s.age + 1,
          health: Math.max(0, s.health - 15),
          age: s.age + 1,
          year: s.year + 1,
          message: '你选择留在国内，作为 CTO 加入顶级资本领投的 AI 大模型初创公司，分得核心股权并开启创业新征程！'
        }),
        nextEventId: 'founder_annual_strategy'
      },
      {
        text: '【急流勇退：佛系定居/养生】套现部分期权，告别内卷享受慢节奏生活 (达成国内隐居结局)',
        effect: (s) => ({
          cash: s.cash + 15,
          health: Math.min(100, s.health + 30),
          age: s.age + 1,
          year: s.year + 1,
          status: 'retired',
          story_flags: { ...(s.story_flags || {}), cn_hermit: true },
          message: '你告别了 996 内卷，在二线城市全款置业养生，过上了有房有存款的舒适慢节奏生活！(佛系隐居结局)'
        }),
        nextEventId: 'end'
      }
    ]
  },

  'phd_job_hunt': {
    id: 'phd_job_hunt',
    title: '【博士求职】降维打击与顶级 Offer 分层抉择',
    description: '顶着 PhD 博士光环，你进入了硅谷人才市场。这不再是一般的初级码农招聘，而是分层走向前沿 AI 科学家或大厂核心研发。',
    choices: [
      {
        text: '【申请 OpenAI / Anthropic】申请 OpenAI / Anthropic 核心研究员 (地狱面试 · 年薪 $80w · O-1 签证)',
        reqBadge: '地狱级门槛 · 需高学术 Impact',
        effect: (s) => {
          const winRate = 0.15 + ((s.impact || 0) >= 35 ? 0.22 : (s.impact || 0) >= 20 ? 0.12 : 0) + (s.leetcode >= 80 ? 0.10 : 0) + (s.school === 'cmu' ? 0.08 : 0) + ((s.network || 10) >= 25 ? 0.08 : 0) + ((s.luck || 20) / 200);
          const win = gameRandom() < winRate;
          return win
            ? { tc: 80, cash: s.cash + 20, health: Math.max(0, s.health - 15), impact: addImpact(s, 10), visa: keepPermanentVisa(s, 'O1 (杰出人才)'), company: 'openai', job_type: 'ai_research', level: 'MTS', message: '震撼硅谷！凭借顶尖的学术论文影响力与前沿架构功底，OpenAI 直接用 $80w 顶配包裹和 O1 签证把你聘为核心研究员 (MTS)！' }
            : { tc: 32, cash: s.cash + 5, health: Math.max(0, s.health - 8), visa: keepPermanentVisa(s, 'H1B (工签)'), company: 'google', job_type: 'big_tech', level: 'L4', message: 'OpenAI 核心研究员面试太残酷了！手撕 Triton 算子挂在最后一轮。好在凭借扎实的博士功底，调剂入职 Google L4 研发岗位 (年薪 $32w)！' };
        },
        nextEventId: (s: GameState) => isTemporaryOrStudentHousing(s) ? 'choose_housing' : 'sv_daily_life'
      },
      {
        text: '【申请科技大厂 Applied Scientist】申请科技大厂 Applied Scientist (应用科学家 · 年薪 $48w · O-1 签证)',
        reqBadge: '需扎实研究成果',
        effect: (s) => {
          const passProb = 0.45 + ((s.impact || 0) >= 20 ? 0.25 : (s.impact || 0) >= 10 ? 0.12 : 0) + (s.leetcode >= 65 ? 0.10 : 0) + ((s.network || 10) >= 20 ? 0.08 : 0) + ((s.luck || 20) / 200);
          const pass = gameRandom() < passProb;
          return pass
            ? { tc: 48, cash: s.cash + 15, impact: addImpact(s, 8), visa: keepPermanentVisa(s, 'O1 (杰出人才)'), company: 'google', job_type: 'ai_research', level: 'L5 (Senior)', message: '大厂的科学家岗位待遇丰厚！不用写纯业务 CRUD，负责核心模型算法架构研发，享受 $48w 高额年薪与 O-1 签证！' }
            : { tc: 32, cash: s.cash + 5, health: Math.max(0, s.health - 6), visa: keepPermanentVisa(s, 'H1B (工签)'), company: 'meta', job_type: 'big_tech', level: 'L4', message: '科学家岗位 Headcount 紧张未能入选，但面试委员会认可你的工程能力，将你调剂入职 Meta L4 研发工程师 (年薪 $32w)！' };
        },
        nextEventId: (s: GameState) => isTemporaryOrStudentHousing(s) ? 'choose_housing' : 'sv_daily_life'
      },
      {
        text: '【大厂研发工程师保底入职】免除高压内卷，直通 Google / Apple 稳定架构组 (定级 L4 · 年薪 $32w · 良好 WLB)',
        effect: (s) => ({
          tc: 32,
          cash: s.cash + 6,
          company: 'google',
          job_type: 'big_tech',
          level: 'L4',
          health: Math.min(100, s.health + 5),
          impact: addImpact(s, 3),
          visa: keepPermanentVisa(s, 'H1B (工签)'),
          message: '凭借扎实的博士科研功底，你免去了高压冲顶的风险，直接以 L4 职级入职科技大厂核心稳定组，享受 $32w 起薪与极佳的 WLB！'
        }),
        nextEventId: (s: GameState) => isTemporaryOrStudentHousing(s) ? 'choose_housing' : 'sv_daily_life'
      }
    ]
  }
};
