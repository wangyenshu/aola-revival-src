package mmo.play.scene
{
   import flash.display.DisplayObject;
   import flash.display.DisplayObjectContainer;
   import flash.display.InteractiveObject;
   import flash.display.MovieClip;
   import flash.display.Shape;
   import flash.display.SimpleButton;
   import flash.display.Sprite;
   import flash.events.Event;
   import flash.filters.BlurFilter;
   import flash.filters.DropShadowFilter;
   import flash.filters.GlowFilter;
   import flash.events.MouseEvent;
   import flash.geom.Point;
   import flash.geom.Rectangle;
   import mmo.loader.LoadingSpriteType;
   import mmo.loader.SimpleCustomLoader;
   import mmo.common.simplemoviehelper.ShowMovieOrCartoonHelper;
   import flash.text.TextField;
   import flash.text.TextFormat;
   import flash.system.ApplicationDomain;
   import flash.utils.getQualifiedClassName;
   import flash.utils.getTimer;
   import mmo.common.ProgressFullSprite;
   import mmo.common.shareobject.LocalStore;
   import mmo.common.dialog.NewDialog;
   import mmo.common.AlignType;
   import mmo.common.utils.panel.PanelEffect;
   import mmo.common.utils.panel.modaldialog.ModalDialogManager;
   import mmo.interfaces.team.ITeamService;
   import mmo.common.eventdispatcher.CommonEventDispatcher;
   import mmo.framework.comm.SocketClient;
   import mmo.framework.comm.SocketClientEvent;
   import mmo.common.utils.movie.MovieManager;
   import mmo.common.utils.tips.TipsManager;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.kingtower.IKingTowerService;
   import mmo.interfaces.LaterServices;
   import mmo.interfaces.gather.IGatherService;
   import mmo.interfaces.greendragon.IGreenDragonService;
   import mmo.interfaces.pet.peticon.PetIconContainer;
   import mmo.interfaces.pet.peticon.PetIconEvent;
   import mmo.interfaces.pet.peticon.PetIconType;
   import mmo.interfaces.resource.ResourceServiceEvent;
   import mmo.interfaces.ServiceNames;
   import mmo.interfaces.shoot.IShootService;
   import mmo.interfaces.shoot.ShootServiceEvent;
   import mmo.interfaces.shoot.data.ShootInfo;
   import mmo.interfaces.shoot.data.ShootTargetTypes;
   import mmo.interfaces.shoot.data.TargetInfo;
   import mmo.interfaces.task.ITaskNpcService;
   import mmo.interfaces.task.ITaskService;
   import mmo.interfaces.task.TaskEvent;
   import mmo.interfaces.task.TaskEventDispatcher;
   import mmo.loader.layer.LayerManager;
   import mmo.loader.scheduler.ResScheduler;
   import mmo.play.activity.helper.Panel_Helper;
   import mmo.revival.RIcon;
   import mmo.revival.RLog;
   import mmo.play.player.PlayerManager;
   import mmo.play.player.sceneplayer.ScenePetAvatar;
   import mmo.play.scene.helper.cilckandhit.ClickAndHitEvent;
   import mmo.play.scene.helper.cilckandhit.ClickAndHitHelper;
   import mmo.play.player.movable.MovableEvent;
   import mmo.play.action.ActionHelper;
   import mmo.common.act_operation.SceneItemClickHandler;
   import mmo.loader.common.datastructures.ResourceObject;

   /**
    * REVIVAL. Small fixes to scenes whose files are later copies, made when
    * the scene is shown (SceneManager, after SCENE_INITED).
    *
    * The lift of the shops (btnLadder, "点我前往其他楼层", showing 种植园,
    * 家具店 and 服装店): in the later copies of 家具店 (2017), 服装店 and
    * 种植园 (2018) nothing listens to it any more. A click shows the three
    * floors to go to.
    *
    * 体育馆's 斑比向前冲 (a later game, its button in the later scene).
    * 日月之境 and 木石之境: their way back to 崩坏的上古神殿. 艺术馆: its door
    * to 博物馆大厅, moved off the room in the later copy. 古代遗迹, 龙族圣殿 and
    * 亚比训练室: doors their later copies lost (spot, ARRIVALS). 蓝宝石要塞, 六芒前殿,
    * 奇灵神树, 六芒内殿 and 龙族圣殿: the later copies' advertisements are hidden
    * (LATER_PROMOS).
    *
    * NPC menus (the 功能 the 30 Nov 2012 world map lists for places): the
    * revival's NPC service has no per-NPC menus, while the later scenes still
    * answer the choices of the later NpcMenu table (爱心天使协会 donate_union …,
    * task/tasknpc config/npc/NpcMenu): MENUS gives a room's NPCs those of
    * them whose 2012 function the scene still answers, while the room is shown.
    * Choices whose action starts with "revival_" are answered here (ACTIONS).
    *
    * 奥拉之树 (its scene is being redrawn): its functions hang on names, not
    * places. A button named threeHerosBtn or btnHistoryComic shows 奥拉星历史漫画
    * (the 三英雄与奥拉之辉 comic, taskres/threeHeros of March 2012, as the later
    * scene's threeHerosBtn did), one named btnBallWish or btnWish the 星愿气球
    * (BallWishService.showWishPanel); 历史学者萨鲁奇 (44) offers the comic too.
    */
   public class ScenePatches
   {
      // The lift's floors. 魔力工坊 and 制衣间 (the 职业 rooms of 2010, furnitureshop2 and clothesshop2) are on it too:
      // the rooms of 2012–13 have no door to them (家具店 keeps the arrival point from 魔力工坊, fur2tofur), and
      // their own doors lead back to these shops (RECONSTRUCTED way in).
      private static const FLOORS:Array = [["种植园", "plantpark", "default"], ["家具店", "furnitureshop", "fromplantpark"], ["服装店", "clothesshop", "default"],
         ["魔力工坊", "furnitureshop2", "furtofur2"], ["制衣间", "clothesshop2", "clothtocloth2"]];

      private static var menu:Sprite;

      private static const P121115:String = "revival_panel:activityres/activity121115/";
      private static const P121122:String = "revival_panel:activityres/activity121122/";
      private static const P130117:String = "revival_panel:activityres/activity130117/";
      private static const WNK:String = "activityres/activity130221/wolfandnightking/wolfandnightking|mmo.activity130221.wolfandnightking.WNKingManager";

      private static const FORTRESS_GUARD:Array = [[221, "我想了解堡垒这一层的情况！", "arena_know_level"],
         [221, "我想驯服暗黑系亚比！", "arena_get_bonus"], [221, "我要怎么进入堡垒的下一层？", "arena_come_next"]];

      /** room -> [npcId, choice text, action] (texts and actions of the later NpcMenu unless marked). */
      private static const MENUS:Object = {
         "loveassociation": [[42, "爱心天使协会", "donate_union"], [42, "我要贡献爱心", "donate_donate"], [42, "我需要帮助", "donate_take"]],
         // HELLO技能学习: the scene answers showSkillWakenInfo (RobotSkillService); the choice's words are the map's.
         "helloschool": [[14, "HELLO技能学习", "showSkillWakenInfo"], [14, "HELLO手册", "npc_hellocatalog"]],
         // 教官先锋队 (师徒): the scene answers fastclub_showMasterPanel with MasterSystemService's
         // showRelationshipPanel, which the stand-in lacks; the choice says it is being repaired.
         "fastclub": [[26, "我想了解一下奥拉师徒！", "fastclub_knowMaster"], [26, "我要成为奥拉师徒的一份子！", "revival_stub:MasterSystemService.showRelationshipPanel"]],
         "spacetimechallenge": [[99, "进入亚比对战空间", "YABI_ZHENG_BA"]],
         // 时空隧道: 月耀's choice (the later NpcMenu), which the scene answers with the exchange of both
         // (spacetime/spacetimeexchange); 星耀 (who stood beside him in 2012, 4399's video 时空隧道26-29) offers
         // the same words for his own panel, 星耀碎片 for 星耀套装 or 中级亚比球 (spacetime/spacetimepanel,
         // StarExchangePanel), as his line says (RECONSTRUCTED: the later NpcMenu has no choice of his).
         "spacetime": [[58, "时空隧道奖励兑换", "menu_exchange_moonstuff"],
            [57, "时空隧道奖励兑换", "revival_panel:spacetime/spacetimepanel|mmo.spacetimepanel.StarExchangePanel"]],
         "amusementpark": [[239, "我要兑换奖品", "parkExchange"]],
         "employmenttown": [[465, "职业协会！", "465_occupationMes"], [465, "职业亚比大变身！", "465_evolution"]],
         "yabiunion": [[827, "亚比协会", "827_YabiUnion"]],
         // 联盟建设 (occupationwork/occupationworkservice, a play service of the 2013 config, and the rooms' work
         // files of 2010): 罗伯特, 妮可 and 杰米 of the 职业 rooms.
         "furnitureshop2": [[105, "我要参与联盟建设！", "occupation_scientist"]],
         "clothesshop2": [[106, "我要参与联盟建设！", "occupation_dancer"]],
         "restaurant2": [[107, "我要参与联盟建设！", "occupation_cook"]],
         // 新英雄广场 (the copy of 2014) keeps the handler of 新英雄王大赛 (activity130808/herokingsignup,
         // August 2013) but wires it to nothing: 凡凡 (1047, who stands by the 海选's flag in 六龙星系's
         // quests) offers it (RECONSTRUCTED).
         "newheroking0": [[1047, "新英雄王大赛", "revival_heroking"]],
         // 模拟对战 (virtualfight.ts): 裁判 of its 模拟对战空间, put in 挑战平台 below, offers it.
         "spacetimechallenge3": [[439, "模拟对战", "revival_virtualfight"]],
         "aolatree": [[44, "奥拉星历史漫画", "revival_historycomic"]],
         // 亚比融合 (PetMixService, pet/petmixnew) and 亚比超进化 (the 超进化机, pet/superevolution, rebuilt):
         // the rebuilt 亚比研究中心's art (the 2014 copy) has no machine of its own for them; 贝鲁特 offers
         // them (RECONSTRUCTED: where they are asked for; the 2012 map lists both among its 功能).
         "yabistudy": [[11, "亚比融合", "revival_service:PetMixService"],
            [11, "亚比超进化", "revival_panel:pet/superevolution|mmo.superevolution.SuperEvolutionPanel"]],
         // The 道馆 (the later scenes of their 2015 return lost the masters' 2012 trials): each
         // master offers the map's three functions, opening the panels of November 2012
         // (activityres/activity121115, 121122) where the later scene does not.
         "huanlei": [[833, "幻雷的试炼", P121115 + "thunder/thunderspeedpanel|mmo.activity121115.thunder.thundertrain.panel.ThunderTrainPanel"],
            [833, "雷霆之塔", P121115 + "thunder/thundertower|mmo.activity121115.thunder.thundertower.TowerStartPanel"],
            [833, "踢馆！挑战幻雷！", P121115 + "thunder/thunderchallenge|mmo.activity121115.thunder.thunderchallenge.panel.ThunderChallengePanel"]],
         "huanyan": [[831, "最强力量PK战", P121115 + "activity_fire/powerfight|mmo.activity121115.activity_fire.powerfight.PowerFightMainPanel"],
            [831, "爆发力大冲击", P121115 + "activity_fire/breakout|mmo.activity121115.activity_fire.breakout.BreakOutMainPanel"],
            [831, "踢馆！挑战幻炎！", P121115 + "activity_fire/huanyanchallenge|mmo.activity121115.activity_fire.huanyanchallenge.HuanYanChallengePanel"]],
         "huanliu": [[832, "最强防御pk战", P121115 + "water/waterdefence|mmo.activity121115.water.waterdefence.WaterDefineDocClass"],
            [832, "幻流特训营", P121115 + "huanliu/trainmain|mmo.activity121115.trainroom.TrainRoomMainPanel"],
            [832, "踢馆！挑战幻流！", P121115 + "huanliu/huanliuchallenge|mmo.activity121115.trainroom.HLChallengeMainPanel"]],
         "huanming": [[836, "命运玩偶", P121122 + "fatedollpanel|mmo.activity121122.fate.fatedoll.FateDollMainPanel"],
            [836, "踢馆！挑战幻冥！", "836_HuanMingChallenge"]],
         "huanguang": [[835, "友情的试炼", "835_youqingshilian"], [835, "踢馆！挑战幻光", "835_HuanGuangChallenge"],
            [835, "我的伙伴我做主", P121122 + "myfriends|mmo.activity121122.myfriends.MFMainPanel"]],
         // 太空港's 战队 functions are 指挥官瑞斯's in the 战队要塞 behind it (the scene answers them;
         // SquadService itself is not rebuilt).
         // 蓝宝石要塞 (its later scene answers none of its 2012 functions): 军需官亨特's weekly
         // 蓝宝石礼包 (the era VipGiftService's week panel) and 训练官卢卡斯's 亚比骑乘训练
         // (PetRideTrannig, pet/petridepanel: its copy of 2021 on the 2013 libraries).
         // 军需官亨特 also hands out the 神龙使 of 神龙使领取 (November 2012: its left-top icon is not on this bar; the
         // panel's own words, vipdragons.ts).
         "bluesquare": [[142, "我要领取蓝宝石礼包！", "revival_vipgift"], [148, "亚比骑乘训练", "revival_service:PetRideTrannig"],
            [142, "神龙使领取", "revival_panel:activityres/threemonthsvip/threemonthsvippanel|mmo.threemonthsvip.ThreeMonthsVipPanel"]],
         // 上古使者 (312) of the 灵兽宫: the scene answers knowinfo (his conversation) and secret
         // (the 玄武 water panel, activityres/watercleanpanel of January 2012).
         "temple6": [[312, "我要如何获得灵兽的力量？", "knowinfo"], [312, "上古力量的秘密", "secret"]],
         // 奇灵神树 (a copy of 2020): the challenges of 修罗 and 凯撒 (January 2013) and 召唤奇灵王 that
         // followed; the January scene's buttons for them are lost (the later boss list sends one to
         // this room for both), and 修罗, who stands here, offers them (RECONSTRUCTED; the server's
         // kingbosses.ts).
         "hexagrampalace3": [[517, "挑战修罗", P130117 + "boss/xiuluo|mmo.activity130117.boss.xiuluo.XiuLuoPanel"],
            [517, "挑战凯撒", P130117 + "boss/kaisa|mmo.activity130117.boss.KaiSaPanel"],
            [517, "召唤奇灵王", "revival_panel:activityres/activity130131/qiling/qilingdlg|mmo.activity130131.qiling.QilingDlg"]],
         // 天神圣殿: 拉诺斯 (795, placed by the rebuilt TaskNpcService) offers the 天空之神's challenge of
         // September 2012 (activity120927/skychallenge, its copy of 2014; the room's 2012 file has no
         // button for it; RECONSTRUCTED).
         "cloudstar6": [[795, "挑战天空之神", "revival_panel:activityres/activity120927/skychallenge|mmo.activity120927.skychallenge.MainPanel"]],
         // 施瓦辛格, 波塞冬 and 赤翼魔龙王 (placed by the rebuilt TaskNpcService where scenearrow's arrows
         // show their rooms' lost buttons) open their challenges of November and December 2012
         // (activity121101/schwarzenegger/challengepanel and activity121206/poseidon_challenge, their
         // copies of 2014; activity121220/abyssevilmainpanel, 2015), as the rooms' openers did.
         "mysticearth4": [[817, "挑战地之神兽", "revival_panel:activityres/activity121101/schwarzenegger/challengepanel|mmo.activity121101.schwarzenegger.MainPanel"]],
         "mysticocean5": [[853, "挑战海洋之神", "revival_panel:activityres/activity121206/poseidon_challenge|mmo.activity121206.poseidonchallenge.PoseidonChallenge"]],
         "msevenstar5": [[862, "魔龙之战", "revival_panel:activityres/activity121220/abyssevilmainpanel|mmo.activity121220.abyssevil.MainPanel"]],
         // 魂塔顶端: 狼王迪洛斯 and 夜王狄米特 (residents of the rebuilt TaskNpcService) open 夜王复出！狼王再现！
         // of February 2013 (activity130221/wolfandnightking, rebuilt on its 2016 copy); the opener
         // of 2013 is lost (RECONSTRUCTED).
         "bailingstar4": [[744, "狼王再现！", "revival_panel:" + WNK], [750, "夜王回归！", "revival_panel:" + WNK]],
         // 恶人山顶 (武神大陆): 关羽 (599) offers his challenge, as the later NpcMenu has it; the scene
         // answers the choice (599_showchallengepanel: fightkingwar/guangyu).
         "fightkingwar3": [[599, "挑战关羽", "599_showchallengepanel"]],
         // 黑星堡垒: 蓝宝卫兵 (221) in each floor's first room, as the later NpcMenu has him; the floors'
         // res (viparena/flooroneres …) answer the choices: the floor's words, the exchange
         // (viparena/exchangepanel: 暗黑系亚比 for the bosses' materials), the way on.
         "viparena1": FORTRESS_GUARD, "viparena4": FORTRESS_GUARD, "viparena7": FORTRESS_GUARD,
         // The 奥拉战记 reward exchange (fbservice/fbexchange): the 奖章 “可向卫兵兑换奖励” at the 副本's
         // door: 冰宫守卫 (81), 倒立金字塔守卫 (131), 蚁兵守卫 (181); the 恐龙奖章 “在恐龙副本入口兑换”, where
         // 馆长阿提斯特 (185) stands (RECONSTRUCTED: the 2012 choice is lost).
         "aixiscene4": [[81, "我要兑换奖励！", "revival_fbexchange:1"]],
         "suolide2": [[131, "我要兑换奖励！", "revival_fbexchange:2"]],
         "siwude4": [[181, "我要兑换奖励！", "revival_fbexchange:3"]],
         "yishuzhidu6": [[185, "我要兑换奖励！", "revival_fbexchange:4"]],
         "teambattlefort": [[340, "我要创建战队", "createSquad"], [340, "我要加入战队", "joinSquad"],
            [340, "我要招收队员", "inviteSquad"], [340, "战队最新公告", "noticeSquad"]]
      };

      /** [npcId, action] of the choices added for the room shown. */
      private static var added:Array = [];
      private static var listening:Boolean;
      private static var comic:MovieClip;

      public static function apply(info:SceneInfo):void
      {
         closeMenu();
         closeComic();
         dropMenus();
         if (info == null || info.scene == null) return;
         try
         {
            addMenus(String(info.sceneName));
         }
         catch (e0:Error) { RLog.error("scene patch menus " + info.sceneName, e0); }
         try
         {
            // The later areas' rooms: their tiles of later years.
            if (LATER_AREA_ROOM.test(String(info.sceneName)) && LATER_PROMOS[info.sceneName]) hide(info, LATER_PROMOS[info.sceneName]);
            if (ACTIVITY_SOON[info.sceneName]) for each (var sn:String in ACTIVITY_SOON[info.sceneName]) takeOver(info, sn, soon);
            holyPower(info);
            switch (String(info.sceneName))
            {
               case "siwude1":
                  meteorVine(info);
                  break;
               case "haiwen1":
                  rainbowFlower(info);
                  break;
               case "yishuzhidu4":
                  artistHouse(info);
                  break;
               case "aolafight2":
                  seaBase();
                  break;
               case "aolafight8":
                  fortressMaze(info);
                  break;
               case "furnitureshop":
               case "clothesshop":
               case "plantpark":
                  if (info.sceneName == "furnitureshop") shopThings(info);
                  if (info.sceneName == "clothesshop") zodiacParkPet(info);
                  lift(info);
                  break;
               case "furnitureshop2":
                  robertsWorkshop(info);
                  break;
               case "clothesshop2":
                  nicolesStudio(info);
                  break;
               case "restaurant":
                  // 飞碟美食塔's door to 科技厨房 (restaurant2), hidden since the 职业 were taken away ("职业联盟正在
                  // 进行改革！"): open again; its arrival point res2tores is the room's own.
                  var et2:DisplayObject = find(info.scene, "et2", 3);
                  if (et2 != null) et2.alpha = 1;
                  door(info, "et2", "restaurant2", "restores2", "科技厨房");
                  jamiesOven(info);
                  break;
               case "twinkingdom1":
                  // 双生王国's 传送飞碟 (the copy of November 2014: 主题公园, 凯撒王座, 蓝宝石要塞): the room's
                  // handler names a panel of another year; its 凯撒王座 is a later room, not here.
                  takeOver(info, "btnFlyShip", function():void
                  {
                     SimpleCustomLoader.loadSingleResource("bariconpanels/kaixueflyshippanel", "mmo.bariconpanels.kaixueparty.FlyShipPanel",
                        LoadingSpriteType.DIALOG_WITHOUT_CANCLE, "加载中，请稍候......", function(panel:*):void
                        {
                           var go2:DisplayObject = (panel as DisplayObjectContainer).getChildByName("btnGo2");
                           if (go2 != null) go2.visible = false;
                           panel.showPanelByData({});
                        });
                  });
                  break;
               case "teambattleoutside":
                  // 地盘争夺赛 (January 2013, 雷克战队's: activity130103/zillionaire2panel): what opened its panel
                  // is lost: 雷克 stands in 太空港, where the 战队 were, and offers it in its talk (RECONSTRUCTED place).
                  entryPet(info, 1373, 520, 420, "雷克", "我是雷克战队的队长雷克！敢不敢和我来一场地盘争夺赛？赢了我，我就做你的伙伴！",
                     [["地盘争夺赛", function():void
                     {
                        SimpleCustomLoader.loadSingleResource("activityres/activity130103/zillionaire2panel", "mmo.activity130103.zillionaire2.Zillionaire2Panel",
                           LoadingSpriteType.DIALOG_WITHOUT_CANCLE, "正在加载……", function(panel:*):void { panel.showPanel(); });
                     }]], "btnZillionaire2");
                  break;
               case "twinkingdom2":
                  // 王城城郊 (a later copy) keeps the handler of 双生机甲 (January 2014) but wires it to nothing,
                  // and names a class its panel does not have (MainPanel: its ChallengePanel). The two sons stand
                  // there (RECONSTRUCTED place) and say their panels' own lines: 擎空 offers 双生机甲's hub (its
                  // MainPanel: 擎空's and 炽天's) and 双生觉醒, 炽天 the hub and 双生合体 (doublelive.ts).
                  entryPet(info, 1893, 380, 330, "擎空", "依次挑战焰之觉醒、疾之觉醒、霸之觉醒、源之觉醒。完成4大觉醒，开启双生进化",
                     [["双生机甲", function():void { twinMechaHub(0); }],
                      ["双生觉醒", function():void
                     {
                        SimpleCustomLoader.loadSingleResource("activityres/activity140123/doublelive/skyoverlord/skyoverlordmainpanel",
                           "mmo.activity140123.doublelive.skyoverlord.SO_MainPanel",
                           LoadingSpriteType.DIALOG_WITHOUT_CANCLE, "正在加载……", function(panel:*):void { panel.showPanel(); });
                     }]], "btnSkyOverlord");
                  entryPet(info, 1902, 600, 430, "炽天", "依次挑战空之精魄、炽之精魄、源之精魄，集齐3颗精魄即可开启双生融合！",
                     [["双生机甲", function():void { twinMechaHub(1); }],
                      ["双生合体", function():void
                     {
                        SimpleCustomLoader.loadSingleResource("activityres/activity140123/doublelive/burnsky/burnsky_main",
                           "mmo.activity140123.doublelive.burnsky.BS_Main",
                           LoadingSpriteType.DIALOG_WITHOUT_CANCLE, "正在加载……", function(panel:*):void { panel.showPanel(); });
                     }]], "btnTwinMecha");
                  break;
               case "starsquare":
                  // 千年瑞兽 (新春, February 2013: ruishou.ts) "前来奥拉星贺岁": its opener is lost; it stands in the
                  // 奥拉广场 of the 春节 (喜气盈门, the room's copy), by the red carpet (RECONSTRUCTED place).
                  scenePet(info, 1450, 660, 300, "千年瑞兽", function():void
                  {
                     Panel_Helper.loadResAndShow("activityres/activity130207/ruishou/ruishou", "mmo.activity130207.ruishou.DocClass");
                  }, "btnRuiShou");
                  break;
               case "zodiac0":
                  // 太阳神殿 (the copy of 2024): its 天界之门 (scene/zodiac/transdoor, the panel of the
                  // twelve temples) is no longer wired to anything: on the hall's middle, where its
                  // later tile stood. Each temple's film has its 前往 (ZodiacDoor).
                  panelSpot(info, new Rectangle(410, 180, 150, 150), "天界之门", function():void
                  {
                     SimpleCustomLoader.loadSingleResource("scene/zodiac/transdoor", "mmo.scene.zodiac.transdoor.TransDoorPanel",
                        LoadingSpriteType.DIALOG_WITHOUT_CANCLE, "加载中，请稍候......", function(panel:*):void
                     {
                        panel.showPanelByData({});
                        ZodiacDoor.decorate(panel);
                     });
                  });
                  break;
               case "zodiac3": case "zodiac4": case "zodiac5": case "zodiac6": case "zodiac7": case "zodiac8":
               case "zodiac9": case "zodiac10": case "zodiac11": case "zodiac12":
                  // 天界十二宫's palaces (the copies of 2013): each one's 天神 button opens the month's 天神
                  // panel, of which only 圣古神殿's (苏恩克, December 2013) is kept: the others' 天神 are
                  // shown by ZodiacGodPanel.
                  takeOver(info, "btnZodiac", function():void { ZodiacGodPanel.show(ZodiacGodPanel.monthOf(info.sceneName)); });
                  break;
               case "starshinecity0":
                  // 星辉城池 (a copy of 2025) still has the handlers of 燃烧吧！火星诺 and 战斗吧！水星诺
                  // (March 2013, starshine.ts) but none of their places in the room: 火星诺 on the ground
                  // on the fire's side and 水星诺 on the 星阵 open them (RECONSTRUCTED places), as the room's
                  // handlers did (the 星诺家族 panel sends one here for both).
                  nuoNpc(info, 1467, 240, 390, "燃烧吧！火星诺", function():void
                  {
                     nuoActivity("ACT130301_MARS_CLICKED", "activityres/activity130228/mars/marsstory", "mmo.activity130228.mars.MarsStory",
                        "activityres/activity130228/mars/marsmainpanel", "mmo.activity130228.mars.MarsMainPanel", true);
                  });
                  nuoNpc(info, 1469, 700, 400, "战斗吧！水星诺", function():void
                  {
                     nuoActivity("MERCURY_0227", "activityres/activity130228/mercury/mercury_story", "mmo.activity130228.mercury.MercuryStory",
                        "activityres/activity130228/mercury/mercury_main", "mmo.activity130228.mercury.MercuryMain", false);
                  });
                  break;
               case "starshinecity1":
                  // 星之崖 (a copy of 2026): 逆袭吧！数码星诺 (March 2013), 数码星诺 by the room's pink crystals; and
                  // 圣灵星诺 (March 2013, xingnuo.ts), whose handlers the room keeps (onClickShlxnchzh) but whose
                  // place it lost: on the tile at the left (RECONSTRUCTED place).
                  nuoNpc(info, 1471, 700, 480, "逆袭吧！数码星诺", function():void
                  {
                     nuoActivity(null, null, null, "activityres/activity130307/datastar/mainpanel", "mmo.activity130307.datastar.MainPanel", false);
                  });
                  nuoNpc(info, 1473, 210, 400, "圣灵星诺", showHolyNuo);
                  break;
               case "starshinecity2":
                  // 星辉角斗场 (a copy of 2024): 前进吧！木星诺！ and 机械星诺 (March 2013, xingnuo.ts), whose panels
                  // send one here to catch 小星诺; the room's later copy has no way to them: 木星诺 by the gate on
                  // the left, 机械星诺 by the one on the right (RECONSTRUCTED places). The panels show their own
                  // stories the first time.
                  // 木星诺's story the first time (its panel's own key, ACT130315_WOODNUO_CLICKED, as the panel's
                  // LocalStore.allowStore is not there: all.sh).
                  nuoNpc(info, 1481, 220, 370, "前进吧！木星诺！", function():void
                  {
                     nuoActivity("ACT130315_WOODNUO_CLICKED", "activityres/activity130314/woodnuo/woodnuostory", "mmo.activity130314.woodnuo.WoodNuoStory",
                        "activityres/activity130314/woodnuo/woodnuomainpanel", "mmo.activity130314.woodnuo.WoodNuoMainPanel", true);
                  });
                  nuoNpc(info, 1483, 690, 360, "机械星诺", function():void
                  {
                     if (inTeam("组队状态下不能参加此活动！")) return;
                     SimpleCustomLoader.loadSingleResource("activityres/activity130314/burstrobot/burstrobotmainpanel", "mmo.activity130314.burstrobot.BurstRobotMainPanel",
                        LoadingSpriteType.DIALOG_WITHOUT_CANCLE, "加载中，请稍等...", function(panel:*):void { panel.showPanel(); });
                  });
                  break;
               case "starshinecity3":
                  // 星辉圣殿 (a copy of 2025): 摇滚吧！电星诺！ and 奋起吧！冰星诺！ (March 2013, xingnuo.ts); the room
                  // keeps their handlers (onClickBtnEl, onClickIceStar) but not their places: 电星诺 by the tower,
                  // 冰星诺 on the ring's right (RECONSTRUCTED places).
                  nuoNpc(info, 1491, 420, 320, "摇滚吧！电星诺！", showElectricNuo);
                  nuoNpc(info, 1493, 790, 370, "奋起吧！冰星诺！", function():void
                  {
                     if (inTeam("组队状态不能参加“奋起吧！冰星诺！”哦！")) return;
                     SimpleCustomLoader.loadSingleResource("activityres/activity130321/icestar/entrance", "mmo.activity130321.icestar.Entrance",
                        LoadingSpriteType.DIALOG_WITHOUT_CANCLE, "正在加载……", function(panel:*):void { panel.showPanel(); });
                  });
                  break;
               case "starshinecity4":
                  // 日月星殿 (a copy of 2024): 星诺守护 (March 2013, xingnuo.ts), the room's handler kept but not its
                  // place: 太阳星诺 under the sun and 月亮星诺 under the moon (RECONSTRUCTED places).
                  nuoNpc(info, 1501, 180, 330, "星诺守护", showTutelary);
                  nuoNpc(info, 1503, 780, 330, "星诺守护", showTutelary);
                  break;
               case "giantcordillera1":
                  bearOfYini(info);
                  break;
               case "aixiscene5":
                  crystalMine(info);
                  break;
               case "temple2":
               case "temple3":
                  // 日月之境 and 木石之境 (later copies) keep their first door (et1) hidden and
                  // without a target: in 2013 it led back to 崩坏的上古神殿.
                  door(info, "et1", "temple1", "from" + info.sceneName, "崩坏的上古神殿");
                  break;
               case "arenaexterior":
                  // 堡垒外沿: the 黑星堡垒 stands where 达斯特要塞 stood (奥拉大战, June 2011: 奥拉大战遗址 is the same
                  // platform before the fortress). The 2013 config left 达斯特要塞's galaxy and its entrance out:
                  // the walkway off the platform's right leads to it (RECONSTRUCTED way).
                  spot(info, new Rectangle(840, 300, 120, 110), "aolafight1", "toAolafight", "达斯特要塞");
                  break;
               case "aolafight1":
                  // 奥拉大战遗址 was left by the world map (达斯特要塞's galaxy): back to 堡垒外沿 by the walkway on the left.
                  spot(info, new Rectangle(0, 300, 110, 140), "arenaexterior", "fromAolafight", "堡垒外沿");
                  fortressGate(info);
                  break;
               case "bluesquare":
                  // 骑士团长亚瑟 (btnArthur): the later scene opens a later vip/viparthur; he
                  // talks (his December 2012 picture, tasknpc/npc147) and gives the weekly gift.
                  takeOver(info, "btnArthur", showArthur);
                  // 骑乘图鉴 (btnRideBook): the 亚比坐骑图鉴 (book201010); 财富小管家 (btnRMBCreator): the
                  // 晶豆储蓄 of the 星币 machine, as 流星购物街's (the later scene sent it to a later 星币 page).
                  takeOver(info, "btnRideBook", function():void { showHandBook("book201010"); });
                  takeOver(info, "btnRMBCreator", showFortuneManager);
                  hide(info, LATER_PROMOS.bluesquare);
                  // 蓝宝乐园 (万王史诗, April 2014) lay beside the 要塞 (its door leads back here): a way to it
                  // at the walk off the left (RECONSTRUCTED place).
                  spot(info, new Rectangle(0, 245, 90, 95), "kingepic1", "frombluesquare", "蓝宝乐园");
                  break;
               case "hexagrampalace1":
               case "hexagrampalace3":
               case "hexagrampalace4":
               case "kingepic0":
                  hide(info, LATER_PROMOS[info.sceneName]);
                  break;
               case "kingepic1":
                  // 万王史诗 (2014; kingepic.ts): the room's tile of the month (王之永夜•夜辰！) opens the panel,
                  // after 虎跃's film the first time (the room's own pair: activityres/kingepic/fifthgiftmv).
                  takeOver(info, "btnMonth", function():void
                  {
                     filmOnce("kingepic1_kingepic_month", "activityres/kingepic/fifthgiftmv", "mmo.kingepic.fifthmonth.GiftMv", function():void
                     {
                        Panel_Helper.loadResAndShow("bariconpanels/kingepicpanel", "mmo.bariconpanels.kingepic.KingEpicMainPanel");
                     });
                  });
                  break;
               case "gymnasium":
                  // 斑比向前冲: the later scene asks the later GameTable's GAME_NINJA_RUSH (66),
                  // which the 2013 one lacks; the revival's GameManager knows its room.
                  takeOver(info, "btnNinjaRush", function():void { showGame(66); });
                  // 宇宙海盗王 (May 2013): its ships' rooms lead back here, to its panel; its tile is
                  // lost: 泰利船长 (1575), the first ship's captain, opens it (RECONSTRUCTED place).
                  scenePet(info, 1575, 580, 300, "宇宙海盗王", function():void
                  {
                     SimpleCustomLoader.loadSingleResource("activityres/activity130516/pirateking/mainpanel", "mmo.activity130516.pirateking.MainPanel",
                        LoadingSpriteType.DIALOG, "正在加载……", function(panel:*):void { panel.showPanel(); });
                  }, "PirateKing");
                  break;
               case "maintown2":
                  // 极限轰炸 (June 2013): the later 指挥中心 asks the later GameTable's GAME_LIMITBOMB
                  // (64), which the 2013 one lacks; the revival's GameManager knows its room.
                  takeOver(info, "btnlimitbomb", function():void { showGame(64); });
                  // 王者之书 (btnlegendofkingsbook) on the pedestal is a promotion of a later year.
                  hide(info, ["btnlegendofkingsbook"]);
                  break;
               case "maintown1":
                  // 异星传送枢纽: the later scene's door at the teleporter leads to 星际圈 (interstellar),
                  // a later room the 2013 config does not have; the hub sends one to the planets, as
                  // the world map (map/map) does (RECONSTRUCTED: the 2013 scene is lost).
                  opener(info, "et2", "异星传送枢纽", function():void { Panel_Helper.loadResAndShow("map/map", "mmo.map.AolaMapService"); });
                  break;
               case "summerhotspring":
                  // 亚比成长计划 (activityres/activity121108/yabilevelup, November 2012): the 2020
                  // scene has no way to it; 小幻 (its 小幻特训班's) stands on the beach and offers its main
                  // panel in its talk (RECONSTRUCTED).
                  growSign(info);
                  // 绝版狂欢 (July 2013, the 暑假 of its first film: "我们来奥拉星过暑假啦！"; outofprintpet.ts): its tile is lost;
                  // 飞飞龙, one of its six 绝版亚比, stands on the path past the spring and opens its panel, the film the
                  // first time (RECONSTRUCTED place).
                  scenePet(info, 1355, 840, 340, "绝版狂欢", function():void
                  {
                     filmOnce("summerhotspring_outofprintpet_130704", "activityres/activity130704/outofprintpet/oppfirstclickpmovie", "mmo.activity130704.outofprintpet.movie.OPPFirstClickMovie", function():void
                     {
                        Panel_Helper.loadResAndShow("activityres/activity130704/outofprintpet/oppmainpanel", "mmo.activity130704.outofprintpet.OPPMainPanel");
                     });
                  }, "btnOutOfPrint");
                  break;
               case "yishuzhidu2":
                  // 艺术馆: the later copy (2018) moved its door to 博物馆大厅 (et2) above the
                  // room, off the stage; it goes back to the top of the passage between the
                  // pillars at the back, where the room's walkable floor leads.
                  bringBack(info, "et2", 55);
                  break;
               case "msevenstar1":
                  // 古代遗迹 (a copy of August 2013) lost its way to 黑暗星穴, which still sends
                  // players back as from3to1 and takes them in as from1to3: the cave on the left.
                  spot(info, new Rectangle(40, 160, 170, 150), "msevenstar3", "from1to3", "黑暗星穴");
                  // M7星云's return (December 2012): 唤醒传说斗士 and 黑化星宇侠's 封印, of the bar's M7 panel
                  // (their buttons of the room are lost): 怒风侠 and 星宇侠 stand for them (RECONSTRUCTED
                  // places; server mseven.ts).
                  nuoNpc(info, 782, 850, 430, "唤醒传说斗士", function():void
                  {
                     Panel_Helper.loadResAndShow("activityres/msevenactivitypanel", "mmo.msevenavtivity.MainActivityPanel");
                  });
                  nuoNpc(info, 901, 430, 320, "黑化星宇侠", function():void
                  {
                     if (inTeam("组队状态不能挑战星宇侠哦！")) return;
                     Panel_Helper.loadResAndShow("activityres/msevenchallenge", "mmo.msevenchallenge.ChallengePanel");
                  });
                  break;
               case "xielunyan1":
                  // 纵星道馆 (a later copy) draws 疾星特训, 开启六芒星阵 and 挑战星皇 (November 2013) but wires none
                  // of them: as the copy's own unused handlers open them (server blackwing.ts).
                  takeOver(info, "btnffs", function():void
                  {
                     Panel_Helper.loadResAndShow("activityres/activity131114/fightfaststar/fightfaststar", "mmo.activity131114.fightfaststar.main.FightFastStar");
                  });
                  takeOver(info, "btnsixstar", function():void
                  {
                     Panel_Helper.loadResAndShow("activityres/activity131121/opensixstar/mainpanel", "mmo.activity131121.opensixstar.DocClass");
                  });
                  takeOver(info, "btnstarking", function():void
                  {
                     if (inTeam("组队状态下不能参加挑战星皇活动哦！")) return;
                     var h:SceneItemClickHandler = new SceneItemClickHandler("xielunyan1_act_20131121_starking", SocketClient.instance.myUserName);
                     h.setFirstMovieResInfo(new ResourceObject("activityres/activity131121/starking/firstmovie", "mmo.activity131121.starking.firstmovie.FirstMovie"));
                     h.setMovieEndPanelInfo(new ResourceObject("activityres/activity131121/starking/mainpanel", "mmo.activity131121.starking.panel.MainPanel"));
                     h.execute();
                  });
                  break;
               case "msevenstar2":
                  // 龙族圣殿 (a copy of 2020) has no way out: down the carpet on the left to 古代遗迹
                  // (above the corner the control bar's 小精灵 covers).
                  spot(info, new Rectangle(0, 395, 150, 75), "msevenstar1", "from2to1", "古代遗迹");
                  hide(info, LATER_PROMOS.msevenstar2);
                  break;
               case "yabitrain":
                  // 亚比训练室 (a later copy) has no way out: the stairs down to 亚比研究中心 and,
                  // on the right, 实战特训场 (whose 2011 scene leads back here as fromactualcombat).
                  spot(info, new Rectangle(395, 395, 170, 90), "yabistudy", "fromyabitrain", "亚比研究中心");
                  spot(info, new Rectangle(880, 235, 80, 100), "actualcombat", "default", "实战特训场");
                  break;
               case "unicornstar1":
                  // 小独角兽 (unicorn/littleunicorncatch, every five minutes) comes out in 皇宫外城 300 to
                  // the left of where it does in 独角兽密林: behind the January 2013 room's big leaf in
                  // front, where it is hidden and cannot be clicked. It comes out on the stairs instead
                  // (RECONSTRUCTED place), its film and itself as they are added.
                  info.scene.addEventListener(Event.ADDED, function(e:Event):void
                  {
                     var lu:DisplayObject = e.target as DisplayObject;
                     if (lu == null || !/::(LittleUnicorn|AppearMovie)$/.test(getQualifiedClassName(lu))) return;
                     lu.x = 20;
                     lu.y = 30;
                  });
                  break;
               case "templefair":
                  templeFair(info);
                  break;
               case "milkpark":
                  milkPark(info);
                  break;
               case "bingxuestar3":
                  // 暴雪冰山 (2011) keeps its 冰凌花 (btnBingling) and the code that opens 我爱冰凌花
                  // (onShowGetDoudouPanel: activityres/getdoudoupanel), but the January 2013 scene
                  // no longer ties the two: 萝莉豆 ("按照“我爱冰凌花”指示可获得") is given there again
                  // (server planetacts.ts beanOwner1/2; the 冰凌花花瓣 of the 圣诞袜小兔 line).
                  var bingling:Array = [];
                  findAll(info.scene, "btnBingling", 5, bingling);
                  // (The room's picture is drawn over it, where the 2011 room had it on top: brought up.)
                  for each (var bl:InteractiveObject in bingling)
                  {
                     if (bl.parent) bl.parent.setChildIndex(bl, bl.parent.numChildren - 1);
                     TipsManager.getInstance().addTips(bl, "我爱冰凌花");
                  }
                  takeOver(info, "btnBingling", function():void
                  {
                     ResScheduler.getResource("activityres/getdoudoupanel", function(panel:*):void
                     {
                        ModalDialogManager.getInstance().addModalDialog(panel as DisplayObject, AlignType.NONE, PanelEffect.NONE, true, 51, 23, true);
                     }, "mmo.getdoudou.GetDoudouPanel");
                  });
                  break;
               case "woerte3":
                  // 沃尔特海底 3 (a copy of 2015): its onJoinRoom first puts the player in the
                  // diving suit (IMoveStateService.flyWithSuperClothes, which the 2013 interface
                  // lacks) and stops there, before its three gathering points and its 滴滴回家
                  // button: they are set up here (the game: GameTable 59, gameDidiGoHome).
                  gather(info, [[39, "crystal"], [90, "water"], [91, "star"]]);
                  takeOver(info, "gameDidi", function():void { showGame(59); });
                  break;
               case "huanlei":
               case "huanyan":
               case "huanliu":
               case "huanguang":
               case "huanming":
                  master(info, MASTERS[info.sceneName]);
                  if (LATER_PROMOS[info.sceneName]) hide(info, LATER_PROMOS[info.sceneName]);
                  // 签到得小幻 (activity121115/xiaohuan, November 2012): 小幻 by the 惊雷道馆's door.
                  if (info.sceneName == "huanlei") takeOver(info, "btnXiaoHuan", showXiaoHuan);
                  if (info.sceneName == "huanming") fateDoll();
                  // 光明道馆's 友情的试炼 tile (its later copy wires it to nothing): as 幻光's menu does.
                  if (info.sceneName == "huanguang") takeOver(info, "btnYouqingshilian", function():void
                  {
                     TaskEventDispatcher.instance.dispatchEvent(new TaskEvent(TaskEvent.ON_TASK_ACTION, {action: "835_youqingshilian"}));
                  });
                  break;
               case "huanfinal":
                  finalTemple(info);
                  break;
               case "holyarea4":
                  // 荒之雪原's 辉刃艾恩！神兵合体！ (May 2014; its code loads it with the later loadSingleRes).
                  takeOver(info, "btnHRAE", function():void
                  {
                     Panel_Helper.loadResAndShow("activityres/activity140523/hrae/hrae", "mmo.activity140523.hrae.HuiRenAiEn");
                  });
                  break;
               case "holyarea5":
                  // 天极之岛's 圣域大乱斗 and 圣域剑地 (May 2014; the room's code asks the later SceneItemClickHandler's
                  // showFirstMovieEndAndShowPanel for 圣域剑地).
                  takeOver(info, "btnmelee", function():void
                  {
                     Panel_Helper.loadResAndShow("activityres/activity140530/holymelee/holymeleemain", "mmo.activity140530.holymelee.main.HolyMeleeMain");
                  });
                  takeOver(info, "btnShengYuJianDi", function():void
                  {
                     var sy:SceneItemClickHandler = new SceneItemClickHandler("xntz_0523_aolatree", SocketClient.instance.myUserName);
                     sy.setFirstMovieResInfo(new ResourceObject("activityres/activity140523/shengyujiandi/shengyujiandifirstclickmovie", "mmo.activity140523.shengyujiandi.movie.FirstClickMovie"));
                     sy.setMovieEndPanelInfo(new ResourceObject("activityres/activity140523/shengyujiandi/shengyujiandipanel", "mmo.activity140523.shengyujiandi.panel.ShengYuJianDiMainPanel"));
                     sy.execute();
                  });
                  break;
               case "deepsea0":
                  // 深海秘境 (June 2014): 小黑快跳 (the room's own code loads it with the later loader's loadSingleRes).
                  takeOver(info, "btnBJ", function():void
                  {
                     Panel_Helper.loadResAndShow("activityres/activity140606/blackjump/blackjumpmainpanel", "mmo.activity140606.blackjump.main.BJMainPanel");
                  });
                  break;
               case "deepsea1":
                  // 球球小黑奇妙冒险: its film the first time, then its panel (as the room's code has it).
                  takeOver(info, "btnbbxh", function():void
                  {
                     var bb:SceneItemClickHandler = new SceneItemClickHandler("bbxh_0613", SocketClient.instance.myUserName);
                     bb.setFirstMovieResInfo(new ResourceObject("activityres/activity140613/ballballxiaohei/bbxh_firstmovie", "mmo.activity140613.ballballxiaohei_res.movie.FirstMovie"));
                     bb.setMovieEndPanelInfo(new ResourceObject("activityres/activity140613/ballballxiaohei/bbxh_main", "mmo.activity140613.ballballxiaohei.BBXH_Main"));
                     bb.execute();
                  });
                  break;
               case "deepsea3":
                  // 时空巨龙 (June 2014; spacetimedragon.ts): the room's tile is lost (its panel's 任务 leads here);
                  // 时空巨龙 stands here and opens it (its first film the first time, as its panel plays it) (RECONSTRUCTED place).
                  scenePet(info, 2144, 300, 430, "时空巨龙", function():void
                  {
                     Panel_Helper.loadResAndShow("activityres/activity140627/spacetimedragon/spacetimedragon", "mmo.activity140627.spacetimedragon.SpacetimeDragonDocClass");
                  }, "btnSpacetimeDragon");
                  break;
               case "deepsea2":
                  // 骇客小黑数字迷阵.
                  takeOver(info, "btnNumberMaze", function():void
                  {
                     Panel_Helper.loadResAndShow("activityres/activity140620/numbermaze/numbermazepanel", "mmo.activity140620.numbermaze.panel.NumberMazeMainPanel");
                  });
                  break;
               case "apocalypse8":
                  // 苍凉之崖 (the copy of 2016 and after: its code opens 龙魂经验迷阵 and 复活神武月 from tiles
                  // its init no longer makes).
                  // 小辉斗 offers them in its talk.
                  entryPet(info, 2223, 480, 420, "小辉斗", "龙皇的宝藏就藏在龙魂经验迷宫里！七天奇迹·复活神武月也开始了，快来看看吧！",
                     [["龙魂经验迷宫", function():void
                     {
                        Panel_Helper.loadResAndShow("activityres/activity140815/dragonsoulexpmaze/dragonsoulexpmaze_as", "mmo.activity140815.dragonsoulexpmaze.DragonSoulExpMaze");
                     }], ["复活神武月", function():void
                     {
                        Panel_Helper.loadResAndShow("activityres/activity140829/relivegodforcemoon/relivegodforcemoon_as", "mmo.activity140829.relivegodforcemoon.ReliveGodForceMoon");
                     }]], "btnDragonMaze");
                  break;
               case "apocalypse5":
               case "apocalypse7":
               case "apocalypse10":
               case "apocalypse12":
                  sihuang(info);
                  break;
               case "apocalypseheart0":
                  // 究极天天 (October 2014; jiujitiantian.ts): its 副本 lead back to 天启神殿 and open its panel
                  // there; its tile is lost. 鸣天 stands in the hall (RECONSTRUCTED place) with its words of
                  // JJTT_Story0 and offers the panel.
                  entryPet(info, 2294, 330, 370, "鸣天", "没错，这次来，我希望能够通过试炼，完成究极进化！请让我通过天启之门！",
                     [["究极天天", function():void
                     {
                        SimpleCustomLoader.loadSingleResource("activityres/activity141031/jiujitiantian/jiujitiantian_doc", "mmo.activity141031.jiujitiantian.panel.JJTT_MainPanel", LoadingSpriteType.DIALOG, "请稍等……", function(p:*):void
                        {
                           p.showPanelByData({});
                        });
                     }]], "btnJiuJiTianTian");
                  break;
               case "holysword0":
                  // 亚希国 (the copy of 2014) has no way out: its rooms of 2013 lead back to it (人鱼国 by
                  // its left, 国王的房间 from below its stairs). Doors RECONSTRUCTED: the plaza's left edge
                  // to 人鱼国, the castle stairs to 国王的房间.
                  spot(info, new Rectangle(0, 380, 130, 110), "holysword1", "fromHolySword0", "人鱼国");
                  spot(info, new Rectangle(600, 150, 170, 90), "holysword3", "fromHolySword0", "国王的房间");
                  // 剑圣太白, 圣剑守护者 of 亚希国 (June 2013; yaxi.ts): its panel (activityres/mutiweek/
                  // taibai/taibaitab) on the statue of the fountain (RECONSTRUCTED place).
                  panelSpot(info, new Rectangle(790, 190, 130, 150), "剑圣太白", function():void
                  {
                     SimpleCustomLoader.loadSingleResource("activityres/mutiweek/taibai/taibaitab", "mmo.mutiweek.taibai.TBTabMainPanel",
                        LoadingSpriteType.DIALOG_WITHOUT_CANCLE, "请稍候......", function(panel:*):void { panel.showPanelByData({}); });
                  }, "Taibai");
                  break;
               case "majicorsair0":
                  // 麻吉海盗船 (the copy of 2014) keeps the handlers of its 航海图 (taskres/majicorsair/
                  // majicorsairmap, to the four cities) and of 斑比 (activity130502/banbi, its three
                  // forms) but wires neither: the 航海图 on the ship's wheel; 斑比 (1556) itself stands on
                  // the deck by the mast and opens its panel; 蒙奇 (1576), its captain, 海盗王的试炼
                  // (activity130530/hdwdsl; RECONSTRUCTED places).
                  panelSpot(info, new Rectangle(170, 105, 95, 105), "麻吉号航海图", function():void
                  {
                     SimpleCustomLoader.loadSingleResource("taskres/majicorsair/majicorsairmap", "mmo.taskres.majicorsair.MajiCorsairMap",
                        LoadingSpriteType.DIALOG_WITHOUT_CANCLE, "加载中，请稍候......", function(panel:*):void { panel.showPanel(); });
                  }, "Map");
                  scenePet(info, 1556, 375, 250, "斑比", function():void
                  {
                     ResScheduler.getResource("activityres/activity130502/banbi/banbimainpanel", function(panel:*):void { panel.showPanel(); },
                        "mmo.activity130502.banbi.BanbiManager");
                  }, "Banbi");
                  scenePet(info, 1576, 460, 305, "海盗王的试炼", pirateTrial, "Mengqi");
                  break;
               case "themepark":
                  // 光翼联盟 (December 2013) lay beside 主题公园 (its door leads back here): a way to it at
                  // the park's lower right (RECONSTRUCTED place).
                  spot(info, new Rectangle(860, 380, 100, 110), "alliance", "fromthemepark", "光翼联盟");
                  break;
               case "holyarea1":
                  // 艾恩皇子的复国之路 (April 2014): no room of this world has its tile; 艾恩 itself, in 数码迷城
                  // (the way into 云空之国, whose 艾恩 its 篇章 lead to), opens its panel (RECONSTRUCTED place).
                  nuoNpc(info, 2049, 490, 395, "艾恩皇子的复国之路", function():void
                  {
                     if (inTeam("组队状态不能进入哦！")) return;
                     Panel_Helper.loadResAndShow("activityres/activity140430/aienprince/aienprince", "mmo.activity140430.aienprince.main.AiEnPrinceMain");
                  });
                  break;
               case "snowland":
                  // 荒之雪原 (May 2014, 荒之雪原大冒险): its 封印, 冰原石 game and fights are the activity's own
                  // service of the room (adventureofsnowland/snowland, SnowlandDocClass).
                  roomRes("activityres/activity140523/adventureofsnowland/snowland", "mmo.activity140523.adventureofsnowland.main.SnowlandDocClass", "snowland");
                  break;
               case "newheroking3":
                  // 幻象格杀者 (September 2013); its tile is lost: the 亚比 itself, in 幻象海底 (幻象孤岛),
                  // opens its panel (RECONSTRUCTED place).
                  nuoNpc(info, 1736, 690, 350, "挑战幻象格杀者", function():void
                  {
                     if (inTeam("组队状态下不能挑战哦！")) return;
                     Panel_Helper.loadResAndShow("activityres/activity130912/casekill/casekillpanel", "mmo.activity130912.casekill.CaseKillMainPanel");
                  });
                  break;
               case "xielunyan2":
                  // 轰鸣道馆 (a copy of the 超系 era): its 雷霆万钧 神迹觉醒 (btnTA) is of that era: taken away. The
                  // 雷霆 and 万钧 beside it open 雷霆挑战 and 万钧挑战 (November 2013) as the room's own code
                  // wires them (server hongming.ts). The copy keeps the handlers of 莫奈向前冲 and 莫奈的强者之路
                  // but no picture for them: 莫奈 stands in the hall and offers them in its talk, opening them as
                  // those handlers do.
                  hide(info, ["btnTA"]);
                  entryPet(info, 1828, 470, 470, "莫奈", "在莫奈向前冲里可以获得大量鸣之封印！战胜雷霆或万钧的分身，我就跟你走，一起变得更强吧！",
                     [["莫奈的强者之路", function():void
                     {
                        if (inTeam("组队状态下不能进入莫奈的强者之路活动哦！")) return;
                        var road:SceneItemClickHandler = new SceneItemClickHandler("themepark_act_20131128_mndqzzl", SocketClient.instance.myUserName);
                        road.setFirstMovieResInfo(new ResourceObject("activityres/activity131128/molaistrongerroad/firstmovie", "mmo.activity131128.molaistrongerroad.FirstMovie"));
                        road.setMovieEndPanelInfo(new ResourceObject("activityres/activity131128/molaistrongerroad/molaistrongerroad", "mmo.activity131128.molaistrongerroad.MolaiStrongerRoad"));
                        road.execute();
                     }], ["莫奈向前冲", function():void
                     {
                        SimpleCustomLoader.loadSingleResource("activityres/activity131128/monaigo/mainpanel", "mmo.activity131128.monaigo.DocClass",
                           LoadingSpriteType.DIALOG_WITHOUT_CANCLE, "加载中", function(panel:*):void { panel.showPanel(); });
                     }]], "btnMolaiRoad");
                  break;
               case "bailingstar3":
                  // 永夜三巨头 (February 2013; its panel the copy of its re-run, 永夜三将！绝版来袭！, November 2013):
                  // what opened it is lost; 红魔 stands in 凌云圣殿, where the three 大将 face 白灵族 in the 2012
                  // story (RECONSTRUCTED place). The panel's 开始挑战 asks a team of two or more (联机模式).
                  scenePet(info, 973, 700, 430, "永夜三将！绝版来袭！", function():void
                  {
                     SimpleCustomLoader.loadSingleResource("activityres/activity130221/yongyethreetycoon/yongyethreetycoonpanel", "mmo.activity130221.yongyethreetycoon.MainPanel",
                        LoadingSpriteType.DIALOG_WITHOUT_CANCLE, "正在加载……", function(panel:*):void { panel.showPanel(); });
                  }, "btnYongYeThreeTycoon");
                  break;
               case "alliance":
                  // 光翼联盟 (the copy of March 2014): its 天空之城 is not in this world yet (its two 公会 are: trainer.ts,
                  // alchemist.ts). Its 联盟守护者 (赫提, December 2013) opens as the room asks (play.swf's SceneItemClickHandler).
                  hide(info, ["et4"]);
                  // 联盟福利—神宠回归 (December 2013, the room's 联盟挑战回归): the button the room's code still
                  // answers (onLeagueChallengeBack: 帝刃的净化's first film the first time, then the entrance of
                  // 夜兰, 啸天侠 and 帝刃) is not in the March 2014 copy: 夜兰 stands there instead (RECONSTRUCTED place).
                  // 龙刃 (December 2013; longren.ts): its way in is lost (its entrance sends one to this room for
                  // 七星神龙); 龙刃 stands here and opens it (RECONSTRUCTED place).
                  scenePet(info, 1861, 400, 360, "龙刃", function():void
                  {
                     Panel_Helper.loadResAndShow("activityres/activity131219/longrenchallenge/entrance", "mmo.activity131219.longrenchallenge.entrance.EntrancePanel");
                  }, "btnLongRen");
                  scenePet(info, 1170, 560, 430, "联盟福利—神宠回归", function():void
                  {
                     if (inTeam("组队状态下不能进入联盟挑战回归活动哦！")) return;
                     var lc:SceneItemClickHandler = new SceneItemClickHandler("alliance_act_20131212_drhg", SocketClient.instance.myUserName);
                     lc.setFirstMovieResInfo(new ResourceObject("activityres/activity130808/swordchallenge/challengefirstclickmovie", "mmo.swordchallenge.movie.ChallengeFirstClickMovie"));
                     lc.setMovieEndPanelInfo(new ResourceObject("activityres/activity131205/leaguechallengeback/entrance", "mmo.activity131205.leaguechallengeback.entrance.EntrancePanel"));
                     lc.execute();
                  }, "btnLeagueChallengeBack");
                  break;
               case "newheroking12":
                  // 光龙之子——圣·天伊 (January 2014, 六龙 of 新英雄王大赛; its panels the copy of December 2014): what opened it
                  // is lost; 圣·天伊 stands on 璇光空间's platform, by its 光龙 circle (RECONSTRUCTED place). Its entrance: 伊乐亚比蛋, 获得伊乐
                  // (伊乐's own activity) and 开始挑战.
                  scenePet(info, 1896, 450, 260, "光龙之子——圣·天伊", function():void
                  {
                     if (inTeam("组队状态下不能参加伊乐第三态挑战哦")) return;
                     SimpleCustomLoader.loadSingleResource("activityres/activity140109/lightdragonsunyile/yilechallengemain", "mmo.activity140109.lightdragonsunyile.challengemain.LDSYileChallengeMain",
                        LoadingSpriteType.DIALOG_WITHOUT_CANCLE, "正在加载……", function(panel:*):void { panel.showPanel(); });
                  }, "btnLightDragon");
                  break;
               case "newheroking14":
                  // 冰龙之子——冰罗皇 (December 2013, 六龙 of 新英雄王大赛; its panel the copy of June 2016, which plays its
                  // film the first time itself): what opened it is lost; 多多罗 stands in 玄冰大陆, under the 冰龙
                  // (RECONSTRUCTED place).
                  scenePet(info, 1872, 500, 430, "冰龙之子——冰罗皇", function():void
                  {
                     if (inTeam("组队状态下不能参与活动！")) return;
                     SimpleCustomLoader.loadSingleResource("activityres/activity131226/duoduoluochallenge/mainpanel", "mmo.activity131226.duoduoluochallenge.panel.MainPanel",
                        LoadingSpriteType.DIALOG_WITHOUT_CANCLE, "正在加载……", function(panel:*):void { panel.showPanelByData(null); });
                  }, "btnDuoduoluo");
                  break;
               case "newheroking0":
                  // 影龙之子——帝卡降临！！ (October 2013, 六龙 of 新英雄王大赛; its panel the copy of June 2016): what opened it
                  // is lost; 卡皮特 stands in 新英雄广场 (RECONSTRUCTED place). Its film the first time, then its panel.
                  scenePet(info, 1776, 200, 440, "影龙之子——帝卡降临！！", function():void
                  {
                     if (inTeam("组队状态下不能参与“影龙之子--帝卡”挑战哦！")) return;
                     var kp:SceneItemClickHandler = new SceneItemClickHandler("newheroking0_act_20131017_dika", SocketClient.instance.myUserName);
                     kp.setFirstMovieResInfo(new ResourceObject("activityres/activity131017/kapitechallenge/firstmovie", "mmo.activity131017.kapitechallenge.FirstMovie"));
                     kp.setMovieEndPanelInfo(new ResourceObject("activityres/activity131017/kapitechallenge/kapitechallenge", "mmo.activity131017.kapitechallenge.KapiteChallenge"));
                     kp.execute();
                  }, "btnKapite");
                  break;
               case "leiming1":
                  // 炎龙之子——炎·阳！ (September 2013, 六龙 of 新英雄王大赛; its panel the copy of June 2016): what opened it
                  // is lost; 炎·阳 stands in 雷鸣海滨, where it roamed before it met 炎飞 (RECONSTRUCTED place). Its
                  // film the first time, then its panel.
                  scenePet(info, 1753, 640, 380, "炎龙之子——炎·阳！", function():void
                  {
                     if (inTeam("组队状态下不能进行挑战哟！")) return;
                     var openYanYang:Function = function():void
                     {
                        SimpleCustomLoader.loadSingleResource("activityres/activity130926/yanyang/yanyang", "mmo.activity130926.yanyang.YanYangMainPanel",
                           LoadingSpriteType.DIALOG_WITHOUT_CANCLE, "正在加载……", function(panel:*):void { panel.showPanelByData({}); });
                     };
                     var yk:String = "YANYANG_20130926_FIRST";
                     if (LocalStore.getValue(yk, SocketClient.instance.myUserName)) openYanYang();
                     else
                     {
                        LocalStore.setValue(yk, true, SocketClient.instance.myUserName);
                        ShowMovieOrCartoonHelper.showMovieOrCartoon(true, "activityres/activity130926/yanyang/firstmovie", "mmo.activity130926.yanyang.StartMovie", openYanYang);
                     }
                  }, "btnYanYang");
                  break;
               case "temple18":
                  beastHallBack(info);
                  // 灵兽宫主——苍穹圣龙 (March 2013: lingshou.ts): "苍穹圣龙是灵兽宫的一宫之主"; it stands in 灵兽圣殿, the
                  // 灵兽宫's own hall (RECONSTRUCTED place: the room's opener is lost).
                  scenePet(info, 1479, 480, 300, "灵兽宫主——苍穹圣龙", function():void
                  {
                     SimpleCustomLoader.loadSingleResource("activityres/activity130307/lingshougongzhu/lingshougongzhu",
                        "mmo.activity130307.lingshougongzhu.LingShouGongZhuMainPanel", LoadingSpriteType.DIALOG_WITHOUT_CANCLE,
                        "正在加载……", function(panel:*):void { panel.showPanel(); });
                  }, "btnLingShouGongZhu");
                  break;
               case "temple10":
               case "temple17":
               case "temple14":
               case "temple5":
                  // 四大灵兽 (the re-run of September 2013 on the panels of 2012: fourbeasts.ts): each 灵兽 stands in
                  // the room the re-run's hub sends one to (青龙堂, 烈焰宝塔, 寒冰王座, 玄武堂); the January 2013
                  // rooms and their openers are lost (RECONSTRUCTED places).
                  fourBeast(info);
                  if (info.sceneName == "temple10") greenDragonHall(info);
                  // The copies of 2018 lead only back to 灵兽宫; in 2012–13 each 灵兽's hall was the end of its own way,
                  // whose rooms survive and lead to it: 青龙宝殿 (et1 to 青龙堂), 雪人村落 (et2 to 寒冰王座, arriving
                  // by "tem14to13" from it), 赤羽道场 (et2 to 烈焰宝塔, "fromtemple17"), 玄武大道 (et1 to 玄武堂). The
                  // way back is drawn over each hall's left 传送阵 (烈焰宝塔's left edge, where "fromtemple16" arrives)
                  // (RECONSTRUCTED places).
                  var way:Array = BEAST_WAYS[info.sceneName] as Array;
                  if (way != null) spot(info, new Rectangle(way[0], way[1], way[2], way[3]), way[4], way[5], way[6]);
                  beastHallBack(info);
                  // 烈焰宝塔's copy of 2018 carries 朱雀获得 (btnphoenix: the 四灵兽 guide of April 2015,
                  // activity150417/silingshouguid), over 朱雀灵兽: put away.
                  if (info.sceneName == "temple17") hide(info, ["btnphoenix"]);
                  break;
               case "whitenight3":
                  // 黑炎龙 (January 2013): 夜影之渊's button for it and its panel are lost; 黑炎龙 stands in the room
                  // (RECONSTRUCTED place) and opens the copy of January 2015 (blackdragon.ts), whose 觉醒 (an
                  // activity of the 超系 era) is kept out of sight. While 白夜山·夜影之渊 (3362) is played, its own
                  // 黑炎龙 (NPC 899) is in the room: this one is not.
                  blackDragonAside();
                  var wts:ITaskService = ServiceContainer.getService(ITaskService) as ITaskService;
                  if (wts == null || !wts.isUserTaskDoing(3362)) scenePet(info, 1426, 600, 360, "黑炎龙", function():void
                  {
                     SimpleCustomLoader.loadSingleResource("activityres/activity150123/blackdragonchallenge/blackdragonchallenge",
                        "mmo.activity150123.blackdragonchallenge.panel.BDChallengeMainPanel", LoadingSpriteType.DIALOG_WITHOUT_CANCLE,
                        "正在加载……", function(panel:*):void
                        {
                           panel.showPanel();
                           var p:DisplayObject = panel as DisplayObject;
                           var keepOut:Function = function(e:Event):void
                           {
                              var wake:DisplayObject = find(p, "btnWakeUp", 3);
                              if (wake != null) wake.visible = false;
                           };
                           p.addEventListener(Event.ENTER_FRAME, keepOut);
                           p.addEventListener(Event.REMOVED_FROM_STAGE, function(e:Event):void
                           {
                              p.removeEventListener(Event.ENTER_FRAME, keepOut);
                           });
                        });
                  }, "btnBlackDragon");
                  break;
               case "godice4":
                  // 希望之神—奥天 (August 2013; its panel the copy of December 2015): 帝刃 and 圣盾 call 奥天 their
                  // 师父, and the rooms of 神兵浮岛 after 神兵圣域 are lost: 奥天 stands in 神兵圣域 (RECONSTRUCTED place).
                  // Its film the first time, then its panel, as the later room tiles do.
                  scenePet(info, 1716, 640, 250, "希望之神—奥天", function():void
                  {
                     var at:SceneItemClickHandler = new SceneItemClickHandler("godice4_act_20130829_aotian", SocketClient.instance.myUserName);
                     at.setFirstMovieResInfo(new ResourceObject("activityres/activity130829/aotian/firstmovie", "mmo.activity130829.aotian.movie.FirstMovie"));
                     at.setMovieEndPanelInfo(new ResourceObject("activityres/activity130829/aotian/aotianmain", "mmo.activity130829.aotian.main.AotianMain"));
                     at.execute();
                  }, "btnAotian");
                  // 奥天超合体 (超神兵合体, June 2014; its panel the copy of 2020): what opened it is lost; 圣帝奥天 stands
                  // beside 奥天 (RECONSTRUCTED place). Its first film the first time, then its panel (aotiansuper.ts).
                  scenePet(info, 2131, 760, 330, "圣帝奥天", function():void
                  {
                     var sat:SceneItemClickHandler = new SceneItemClickHandler("godice4_act_20140620_atsht", SocketClient.instance.myUserName);
                     sat.setFirstMovieResInfo(new ResourceObject("activityres/activity140620/aotiansuperheti/atsht_firstmovie", "mmo.activity140620.aotiansuperheti_res.movie.FirstMovie"));
                     sat.setMovieEndPanelInfo(new ResourceObject("activityres/activity140620/aotiansuperheti/atsht_main", "mmo.activity140620.aotiansuperheti.ATSHT_Main"));
                     sat.execute();
                  }, "btnSuperAotian");
                  break;
               case "interstellar":
                  // 星际圈 (the copy of 2017): its 兵团基地 (corpsscene3, of 2017) is not in this world.
                  hide(info, ["et1"]);
                  break;
               case "newheroking1":
                  // 新英雄擂台 (the copy of 2014) keeps the handler of 疾风之试炼 (activity130822/
                  // highwindtrial) but wires it to nothing: on the 擂台's throne (RECONSTRUCTED place).
                  panelSpot(info, new Rectangle(285, 140, 150, 175), "疾风之试炼", function():void
                  {
                     if (inTeam("组队状态下不能参与“疾风之试炼”哦！")) return;
                     SimpleCustomLoader.loadSingleResource("activityres/activity130822/highwindtrial/mainpanel", "mmo.activity130822.highwindtrial.MainPanel",
                        LoadingSpriteType.DIALOG_WITHOUT_CANCLE, "正在加载……", function(panel:*):void { panel.showPanelByData({}); });
                  }, "HighWind");
                  break;
               case "wayofwarrior6":
                  // 勇者之路's 勇者神殿 (the copy of January 2015): its way to the second chapter (btnNext, ChallengeHandler's
                  // initNextEntrance), of the 超系 era: taken away.
                  hide(info, ["btnNext"]);
                  break;
               case "newheroking2":
                  // 疾风擂台, entered from 新英雄擂台's 疾风试炼: its way back (RECONSTRUCTED, the left edge).
                  spot(info, new Rectangle(0, 380, 110, 120), "newheroking1", "fromnewheroking2", "新英雄擂台");
                  break;
               case "spacetimechallenge2":
               case "zodiac2":
                  hide(info, LATER_PROMOS[info.sceneName]);
                  break;
               case "spacetimechallenge5":
                  hide(info, LATER_PROMOS[info.sceneName]);
                  // 星座之王——厉轰王 and 十二星座绝版回归 (September 2013; constellation.ts): their panels (the re-run's of
                  // January 2014) lead here ("spacetimechallenge5_act_20140109_lihongwang", "_starts"), whose tiles this
                  // room's copy lacks. 厉轰王 opens its panel; 花羊羊 the 星座's (its first film the first time)
                  // (RECONSTRUCTED places).
                  scenePet(info, 1728, 300, 430, "星座之王——厉轰王", function():void
                  {
                     Panel_Helper.loadResAndShow("activityres/activity130905/lihongwang/lihongwang", "mmo.activity130905.lihongwang.LiHongWang");
                  }, "btnLiHongWang");
                  scenePet(info, 866, 700, 440, "十二星座绝版回归", function():void
                  {
                     filmOnce("spacetimechallenge5_starsback_130906", "activityres/activity130905/starsback/firstmovie", "mmo.activity130905.starsback.FirstMovie", function():void
                     {
                        Panel_Helper.loadResAndShow("activityres/activity130905/starsback/starsback", "mmo.activity130905.starsback.StarsBack");
                     });
                  }, "btnStarsBack");
                  break;
               case "spacetimechallenge3":
                  // 挑战平台 (2014): its 魔方迷宫 (btncube) opens the later activity's panel (newmazecube); in
                  // 2012 it led to the room 魔方迷宫 (cubemansion, whose way out comes back here).
                  takeOver(info, "btncube", function():void { SceneManager.getInstance().loadScene("cubemansion"); });
                  // Its 王牌圣殿 (et7, February 2014: 140227/acetemple) leads to the temple's room, whose code of 2014 is
                  // lost (acetemple0 is the copy of 2025, with no code behind its buttons): it says so.
                  takeOver(info, "et7", soon);
                  // 模拟对战 (2011–2013; virtualfight.ts): this copy keeps the scene's showLayerSelectPanel but no way to
                  // it (its arrow "spacetimechallenge3_act_20130906_moniduizhan" of September 2013 still says it was
                  // here). 裁判 (439), of the 模拟对战空间, stands on the platform and offers it (RECONSTRUCTED place).
                  var judge:Object = npcService();
                  if (judge != null) judge.addNpcToScene(439, 1, 0, 300, 330);
                  break;
               case "spacetimechallenge4":
                  // 王者之域's 英雄道馆 (btnhero, February 2014): its copy of 27 February 2014 shows the 道馆's end ("三英雄
                  // 为维护宇宙和平暂时离开了奥拉星"); the 道馆 are back (update 282): it leads to 火之道馆, as its own
                  // onClickHero of the week before did.
                  takeOver(info, "btnhero", function():void { SceneManager.getInstance().loadScene("firetower"); });
                  // 王者之塔 (October 2013; kingtower.ts): the scene's own onClickKingTower, which asks the later
                  // IKingTowerService of the 2013 container (LaterServices loads its module).
                  takeOver(info, "btnkingtower", function():void
                  {
                     ProgressFullSprite.show();
                     LaterServices.tryGetService(IKingTowerService, function(svc:IKingTowerService, ... _):void
                     {
                        ProgressFullSprite.close();
                        svc.showTowerMainPanel();
                     });
                  });
                  break;
               case "temple12":
                  // 神龙重现's 七星神龙 (August 2013; sevendragon.ts): what opened its panel is lost; 七星神龙 waits in 盘龙池
                  // (RECONSTRUCTED place).
                  scenePet(info, 290, 620, 420, "七星神龙", function():void
                  {
                     Panel_Helper.loadResAndShow("activityres/activity130801/sevendragon/sevendragonpanel", "mmo.activity130801.sevendragon.DocClass");
                  }, "btnSevenDragon");
                  break;
               case "toolshop":
                  // The 狂欢 bags of October 2013 (giftbags.ts): their panel (activity131017/bluebingegiftbag), whose way in
                  // is lost; 战魂猛犸, its first bag's 亚比, stands by the 道具店's floor and opens it (RECONSTRUCTED place).
                  scenePet(info, 1514, 690, 440, "战魂猛犸礼包", function():void
                  {
                     Panel_Helper.loadResAndShow("activityres/activity131017/bluebingegiftbag/bluebingegiftbag", "mmo.activity131017.bluebingegiftbag.BlueBingeGiftBagMainPanel");
                  }, "btnBlueBinge");
                  break;
               case "jiabistar2":
                  // 创世星灵 (March 2014; createworld.ts): its tile is lost; 创世星灵 stands on 洪荒大陆's stone circle and opens
                  // its panel (which plays its first film the first time itself) (RECONSTRUCTED place).
                  scenePet(info, 1999, 740, 420, "创世星灵", function():void
                  {
                     Panel_Helper.loadResAndShow("activityres/activity140320/createworld/createworld", "mmo.activity140320.createworld.main.CreateWorldMainPanel");
                  }, "btnCreateWorld");
                  break;
               case "fightspace2":
                  // 风暴龙 (April 2014; stormdragon.ts): its tile is lost; 小风龙, "未进化的风暴王者", stands in 斗魂空间's
                  // 环宇核心 and opens its panel, its first film the first time (RECONSTRUCTED place).
                  scenePet(info, 2032, 700, 420, "风暴龙", function():void
                  {
                     filmOnce("fightspace2_stormdragon_140410", "activityres/activity140410/stormdragon/sd_firstmovie", "mmo.activity140410.stormdragon_res.movie.FirstMovie", function():void
                     {
                        Panel_Helper.loadResAndShow("activityres/activity140410/stormdragon/sd_main", "mmo.activity140410.stormdragon.SD_Main");
                     });
                  }, "btnStormDragon");
                  break;
               case "fightkingwar6":
                  // 三国群英会—觉醒吧！卧龙诸葛 (October 2013; sanguo2.ts): its tile (in the 狂欢月 of 2013) is lost; 迷雾龙
                  // stands in 卧龙岗 and opens it, its first film the first time (RECONSTRUCTED place).
                  scenePet(info, 1782, 640, 430, "三国群英会—觉醒吧！卧龙诸葛", function():void
                  {
                     filmOnce("fightkingwar6_downdragon_131024", "activityres/activity131024/downdragon/firstmovie", "mmo.activity131024.downdragon.movie.FirstMovie", function():void
                     {
                        Panel_Helper.loadResAndShow("activityres/activity131024/downdragon/downdragonmain", "mmo.activity131024.downdragon.main.DowndragonMainPanel");
                     });
                  }, "btnDownDragon");
                  // 三国群英会—人中吕布，马中赤兔 (October 2013; sanguo1.ts), the first of the 三国群英会: its tile is lost too;
                  // 赤兔马 stands beside 迷雾龙 and opens it, its first film the first time (RECONSTRUCTED place).
                  scenePet(info, 838, 330, 450, "三国群英会—人中吕布，马中赤兔", function():void
                  {
                     filmOnce("fightkingwar6_riboud_131017", "activityres/activity131017/riboud/firstmovie", "mmo.activity131017.riboud.movie.FirstMovie", function():void
                     {
                        Panel_Helper.loadResAndShow("activityres/activity131017/riboud/riboudmain", "mmo.activity131017.riboud.main.RiboudMainPanel");
                     });
                  }, "btnRiboud");
                  break;
               case "aolatree":
                  for each (var hn:String in ["threeHerosBtn", "btnHistoryComic"]) takeOver(info, hn, showHistoryComic);
                  for each (var wn:String in ["btnBallWish", "btnWish"]) takeOver(info, wn, showBallWish);
                  // 唤醒回忆！对决炼狱战狮！ (April 2013, 奥拉之树's activity "aolatree_act_20130425_fightlion"; its panel
                  // the copy of January 2014): the room's tile is lost; 炼狱战狮 stands by the tree (RECONSTRUCTED
                  // place). Its panel's 去超进化 opens 圣石计划！炼狱战狮超进化！ (炼狱狮王).
                  scenePet(info, 1538, 280, 410, "唤醒回忆！对决炼狱战狮！", function():void
                  {
                     SimpleCustomLoader.loadSingleResource("activityres/activity130418/fightlion/fightlion", "mmo.activity130418.fightlion.FightLionMainPanel",
                        LoadingSpriteType.DIALOG_WITHOUT_CANCLE, "正在加载……", function(panel:*):void { panel.showPanel(); });
                  }, "btnFightLion");
                  // 翼龙之子—夜羽银风 (February 2014; silverwind.ts): its tile is lost (its panel's 获得凌风 leads here,
                  // to 天羽凌风's); 银风 stands by the tree (RECONSTRUCTED place) and opens its panel.
                  scenePet(info, 1971, 660, 430, "翼龙之子—夜羽银风", function():void
                  {
                     Panel_Helper.loadResAndShow("activityres/activity140227/silverwind/yfcode", "mmo.activity140227.silverwind.panel.YFMainPl");
                  }, "btnSilverWind");
                  // 天羽凌风 (February 2014, the room's "aolatree_tylf_0220"; tianyulingfeng.ts): its tile is lost;
                  // 凌风 stands by the tree (RECONSTRUCTED place) and opens its 挑战.
                  scenePet(info, 1961, 560, 470, "天羽凌风", function():void
                  {
                     Panel_Helper.loadResAndShow("activityres/activity140220/tianyulingfeng/tianyulingfengchallengepanel", "mmo.activity140220.tianyulingfengchallenge.TianYuLingFengChallengeMainPanel");
                  }, "btnTianYuLingFeng");
                  // 皮卡与小佐 (October 2013; pikazuo.ts): the room's tiles ("aolatree_act_20131018_kakaxiu", "_zuoluo",
                  // which their panel's 进化 points at) are lost; 皮卡 opens their panel (its first film the first time),
                  // 卡卡修 卡卡修的超级试炼 (its first film the first time), 佐罗门 佐罗门伙伴的试炼 (RECONSTRUCTED places).
                  scenePet(info, 1441, 400, 480, "皮卡与小佐", function():void
                  {
                     filmOnce("aolatree_pikaxiaozuo_131018", "activityres/activity131017/pikaxiaozuo/firstmovie", "mmo.activity131017.pikaxiaozuo.FirstMovie", function():void
                     {
                        Panel_Helper.loadResAndShow("activityres/activity131017/pikaxiaozuo/mainpanel", "mmo.activity131017.pikaxiaozuo.panel.MainPanel");
                     });
                  }, "btnPikaXiaozuo");
                  scenePet(info, 1442, 770, 380, "卡卡修的超级试炼", function():void
                  {
                     filmOnce("aolatree_kakaxiu_131018", "activityres/activity130207/kkxiu/firstmovie", "mmo.activity130207.kkxiu.FirstMovie", function():void
                     {
                        Panel_Helper.loadResAndShow("activityres/activity130207/kkxiu/kkxiu", "mmo.activity130207.kkxiu.KKXiuMainPanel");
                     });
                  }, "btnKaKaXiu");
                  scenePet(info, 1440, 860, 460, "佐罗门伙伴的试炼", function():void
                  {
                     Panel_Helper.loadResAndShow("activityres/activity130207/zuoluo/zuoluopanel", "mmo.activity130207.zuoluo.ZuoLuoMainPanel");
                  }, "btnZuoLuo");
                  break;
            }
         }
         catch (e:Error) { RLog.error("scene patch " + info.sceneName, e); }
      }

      private static function npcService():Object
      {
         try { return ServiceContainer.getService("TaskNpcService"); } catch (e:Error) {}
         return null;
      }

      private static function addMenus(room:String):void
      {
         var list:Array = MENUS[room] as Array;
         var npc:Object = list ? npcService() : null;
         if (npc == null) return;
         for each (var m:Array in list)
         {
            npc.addNpcInteraction(int(m[0]), String(m[1]), String(m[2]));
            added.push([int(m[0]), String(m[2]), String(m[1])]);
         }
         listen();
      }

      /** The choices of the talks (the NPCs' added choices, the entry 亚比's) are answered in onAction. */
      private static function listen():void
      {
         if (listening) return;
         listening = true;
         TaskEventDispatcher.instance.addEventListener(TaskEvent.ON_TASK_ACTION, onAction);
      }

      private static function dropMenus():void
      {
         var npc:Object = added.length ? npcService() : null;
         for each (var a:Array in added)
         {
            try
            {
               npc.removeNpcInteraction(a[0], a[1]);
               npc.removeNpcInteraction(a[0], a[2]);
            }
            catch (e:Error) {}
         }
         added = [];
      }

      /** The choices answered here. */
      private static function onAction(e:TaskEvent):void
      {
         var action:String = e.params ? String(e.params.action) : "";
         try
         {
            if (action.indexOf("revival_entry:") == 0)
            {
               // A choice of an entryPet's talk: the activity it opens.
               var open:Function = entries[int(action.substr(14))] as Function;
               entries = [];
               if (open != null) open();
               return;
            }
            if (action.indexOf("revival_panel:") == 0)
            {
               // "revival_panel:<file>|<class>": an era panel shown as the scenes show them.
               var pc:Array = action.substr(14).split("|");
               Panel_Helper.loadResAndShow(pc[0], pc[1]);
               return;
            }
            if (action.indexOf("revival_stub:") == 0)
            {
               RLog.stub(action.substr(13));
               return;
            }
            if (action.indexOf("revival_fbexchange:") == 0)
            {
               // "revival_fbexchange:<FbExchangeTypes>": a 副本's reward exchange.
               var fbType:int = int(action.substr(19));
               ServiceContainer.instance.tryGetService("FbExchangeService", function(fx:*, o1:Object = null):void
               {
                  try { if (fx != null) fx.showExchangePanel(fbType); } catch (e4:Error) { RLog.error("scene patch " + action, e4); }
               });
               return;
            }
            if (action.indexOf("revival_service:") == 0)
            {
               // "revival_service:<name>": a 2013 service's panel (IShowPanel).
               ServiceContainer.instance.tryGetService(action.substr(16), function(svc:*, o:Object = null):void
               {
                  try { if (svc != null) svc.showPanel(); } catch (e2:Error) { RLog.error("scene patch " + action, e2); }
               });
               return;
            }
            switch (action)
            {
               case "765_OpenDoor": hexagonLock(); break;
               // 皮皮和甜甜 (557) of 伢牙乐大庙会: Templefair.onTaskAction, which its emptied init no longer listens with.
               case "557_mainActivityPanel": yayale("showActivityPanel"); break;
               case "557_dialPanel": yayale("showAwardPanel"); break;
               case "557_exchangePanel": yayale("showExchangePanel"); break;
               case "loadGame": seaGame(); break;
               case "revival_historycomic": showHistoryComic(); break;
               case "revival_heroking": heroKingSignUp(); break;
               case "revival_virtualfight": showVirtualFight(); break;
               case "revival_vipgift":
                  ServiceContainer.instance.tryGetService("VipGiftService", function(svc:*, o:Object = null):void
                  {
                     try { if (svc != null) svc.showPanel("mmo.vip.gift.WeekSelectPanel"); } catch (e3:Error) { RLog.error("scene patch vipgift", e3); }
                  });
                  break;
            }
         }
         catch (err:Error) { RLog.error("scene patch action " + action, err); }
      }

      /** The quest steps 亚瑟 (147) answers at his button in 蓝宝石要塞 (talk keys 147_<step>_bluesquare). */
      private static const ARTHUR_STEPS:Array = [940, 946, 949, 951, 976, 978, 987, 1623];

      /**
       * 骑士团长亚瑟's talk: his greeting of January 2012 (4399's video 奥拉大决战); its button is the revival's weekly
       * 蓝宝石礼包 (the video's is the 蓝宝石邀请奖励 of the time).
       */
      private static function showHandBook(no:String, page:int = 0):void
      {
         ServiceContainer.instance.tryGetService("HandBookService", function(svc:*, o:Object = null):void
         {
            if (svc != null) svc.showPage(no, page);
         }, null);
      }

      private static function showFortuneManager():void
      {
         ServiceContainer.instance.tryGetService("FortuneManagerService", function(svc:*, o:Object = null):void
         {
            if (svc != null) svc.showPanelByData({zhuZaoTabIndex: 2});
         }, null);
      }

      private static function showArthur():void
      {
         var npc:Object = npcService();
         if (npc == null) return;
         // 奥拉星反击战, 潜入达斯特要塞, 扑朔迷离的地图 and 奥拉大决战 report to him here, and 萨鲁奇's gift comes to him
         // (周年庆的礼物, 1623): while such a step is being done, its talk.
         var ts:ITaskService = ServiceContainer.getService(ITaskService) as ITaskService;
         for each (var step:int in ARTHUR_STEPS)
         {
            if (ts != null && ts.isUserTaskDoing(step))
            {
               npc.showNpcPanel(147, step, "bluesquare");
               return;
            }
         }
         npc.showNpcPanelFreelyByXml(<config>
               <context npcId="147" str="光荣的蓝宝骑士，快来参与蓝宝石召集令，抗击达斯特！">
                  <choice str="我要领取蓝宝石礼包！" action="revival_vipgift"/>
               </context>
            </config>, 147);
      }

      /** 奥拉星历史漫画: the comic of the three heroes and the 奥拉之辉 (taskres/threeHeros, mmo.task140.ThreeHerosMovie). */
      private static function showHistoryComic():void
      {
         if (comic != null) return;
         var cls:String = "mmo.task140.ThreeHerosMovie";
         // Asked in this scene: a scene changed while the comic loads does not get it.
         var asked:* = SceneManager.getInstance().loadedSceneInfo;
         var play:Function = function(o:* = null):void
         {
            ProgressFullSprite.close();
            if (SceneManager.getInstance().loadedSceneInfo != asked) return;
            if (comic != null || !ApplicationDomain.currentDomain.hasDefinition(cls)) return;
            var c:Class = ApplicationDomain.currentDomain.getDefinition(cls) as Class;
            comic = new c() as MovieClip;
            if (comic == null) return;
            MovieManager.getInstance().addMovie(comic, false);
            comic.addEventListener(MouseEvent.CLICK, function(ev:MouseEvent):void
            {
               if (ev.target is flash.display.SimpleButton && ev.target.name == "cloBtn") closeComic();
            }, true);
         };
         if (ApplicationDomain.currentDomain.hasDefinition(cls)) play();
         else
         {
            ProgressFullSprite.show();
            ResScheduler.getResource("taskres/threeHeros", play, cls, function(e:* = null):void
            {
               ProgressFullSprite.close();
               RLog.log("scene patch: no taskres/threeHeros");
            });
         }
      }

      private static var growInited:Boolean;

      private static function growSign(info:SceneInfo):void
      {
         entryPet(info, 1292, 330, 430, "小幻", "小幻特训班开班啦！练成满级亚比就能领取奖励，想要成为亚比冲级王的话，千万别错过哦！",
            [["亚比成长计划", function():void
            {
               ServiceContainer.instance.tryGetService("YabiLevelUpService", function(svc:*, o:Object = null):void
               {
                  try
                  {
                     if (svc == null) return;
                     if (!growInited)
                     {
                        growInited = true;
                        svc.init();
                     }
                     svc.showMainPanel();
                  }
                  catch (e:Error) { RLog.error("scene patch yabilevelup", e); }
               });
            }]], "btnYabiLevelUp");
      }

      /** The comic ends with its close button, or when the scene changes. */
      private static function closeComic():void
      {
         if (comic == null) return;
         try
         {
            comic.stop();
            MovieManager.getInstance().removeMovie(comic);
         }
         catch (e:Error) {}
         comic = null;
      }

      /** 星愿气球: the era BallWishService's wish panel. */
      private static function showBallWish():void
      {
         ServiceContainer.instance.tryGetService("BallWishService", function(svc:*, o:Object = null):void
         {
            try { if (svc != null) svc.showWishPanel(); } catch (e:Error) { RLog.error("scene patch ballwish", e); }
         });
      }

      private static function find(d:DisplayObject, name:String, depth:int = 4):DisplayObject
      {
         if (d == null) return null;
         if (d.name == name) return d;
         var c:DisplayObjectContainer = d as DisplayObjectContainer;
         if (c == null || depth <= 0) return null;
         for (var i:int = 0; i < c.numChildren; i++)
         {
            var f:DisplayObject = find(c.getChildAt(i), name, depth - 1);
            if (f != null) return f;
         }
         return null;
      }

      /**
       * 幻灵之域 (the scenes of its 2015 return): the statue by each 道馆's 踢馆 is the master's 超系
       * form of 2015, its sign naming it (踢馆！挑战 幻·绝雷, 幻·破炎, 幻·御流, 幻·耀光, 幻·夜冥).
       * The 2012 masters were 幻雷, 幻炎, 幻流, 幻光 and 幻冥, whom the 踢馆 fights (server gyms.ts):
       * their own big pictures (peticon …_L) stand there, with the sign 踢馆！挑战 and their name.
       * [button, 亚比, name].
       */
      private static const MASTERS:Object = {
         huanlei: ["btnThunder", 1300, "幻雷"],
         huanyan: ["btnfinal", 1296, "幻炎"],
         huanliu: ["btnfinal", 1298, "幻流"],
         huanguang: ["btnTiguanhuanguan", 1307, "幻光"],
         huanming: ["btnChaohuanming", 1309, "幻冥"]
      };

      /**
       * 命运玩偶 in the 命运道馆 (activity121122/fate/fatedoll of November 2012, an IResourceService of
       * the room: the scene's list of them is lost). Its dolls, its walk and its looks follow the 命运
       * the doll's panel (fatedollpanel) turns up.
       */
      private static function fateDoll():void
      {
         roomRes("activityres/activity121122/fate/fatedoll", "mmo.activity121122.fate.fatedoll.FateDoll", "fatedoll");
      }

      /**
       * A room's IResourceService (the later scene list that named them is lost): started as the room
       * is shown (init: it asks the server what it needs), told the scene is up once it is ready
       * (onInited), disposed as the room is left.
       */
      private static function roomRes(url:String, cls:String, what:String):void
      {
         var asked:* = SceneManager.getInstance().loadedSceneInfo;
         SceneManager.getInstance().addEventListener(SceneManagerEvent.UNLOAD_SCENE, leaveRoomRes);
         ResScheduler.getResource(url, function(svc:*):void
         {
            if (svc == null) return;
            if (SceneManager.getInstance().loadedSceneInfo != asked || roomSvc != null)
            {
               if (svc != roomSvc) try { svc.dispose(); } catch (e0:Error) {}
               return;
            }
            roomSvc = svc;
            svc.addEventListener(ResourceServiceEvent.onInited, function(e:Event):void
            {
               if (roomSvc == svc) try { svc.onSceneInited(); } catch (e1:Error) { RLog.error(what + ": scene", e1); }
            });
            try { svc.init(); } catch (e2:Error) { RLog.error(what + ": init", e2); }
         }, cls);
      }

      private static var roomSvc:*;

      private static function leaveRoomRes(e:Event):void
      {
         SceneManager.getInstance().removeEventListener(SceneManagerEvent.UNLOAD_SCENE, leaveRoomRes);
         var svc:* = roomSvc;
         roomSvc = null;
         if (svc != null) try { svc.dispose(); } catch (e0:Error) { RLog.error("room resource: dispose", e0); }
      }

      private static function master(info:SceneInfo, m:Array):void
      {
         var btn:SimpleButton = m ? find(info.scene, String(m[0]), 4) as SimpleButton : null;
         if (btn == null || btn.upState == null) return;
         // The place the statue and its sign took.
         var b:Rectangle = btn.upState.getBounds(btn.upState);
         var look:Sprite = new Sprite();
         var icon:PetIconContainer = RIcon.container(int(m[1]), PetIconType.LARGE, false);
         look.addChild(icon);
         var sign:Sprite = masterSign(String(m[2]));
         look.addChild(sign);
         sign.x = b.x + (b.width - sign.width) / 2;
         sign.y = b.bottom - sign.height;
         icon.addEventListener(PetIconEvent.ON_ICON_LOADED, function(e:Event):void
         {
            var ib:Rectangle = icon.getBounds(icon);
            if (ib.width < 1 || ib.height < 1) return;
            var k:Number = Math.min((b.height - sign.height * 0.5) / ib.height, b.width / ib.width);
            icon.scaleX = icon.scaleY = k;
            icon.x = b.x + b.width / 2 - (ib.x + ib.width / 2) * k;
            icon.y = b.bottom - sign.height * 0.5 - ib.bottom * k;
         });
         icon.startLoad();
         // One picture beside the button, where its states were: one display object as the up, over and
         // down states is run once for each by Ruffle, its 亚比 moving three times as fast. The button keeps
         // its hit area (the statue and its sign) for the clicks.
         if (btn.hitTestState == null) btn.hitTestState = btn.upState;
         look.transform.matrix = btn.transform.matrix;
         look.name = btn.name + "Look";
         look.mouseEnabled = look.mouseChildren = false;
         btn.parent.addChildAt(look, btn.parent.getChildIndex(btn));
         btn.upState = new Sprite();
         btn.overState = new Sprite();
         btn.downState = new Sprite();
         btn.addEventListener(MouseEvent.ROLL_OVER, function(e:MouseEvent):void { look.filters = [new GlowFilter(0xFFFFFF, 1, 10, 10, 2)]; });
         btn.addEventListener(MouseEvent.ROLL_OUT, function(e:MouseEvent):void { look.filters = []; });
         // A click opens the 踢馆, as its master's menu does (MENUS).
         var tiguan:String = null;
         for each (var item:Array in MENUS[info.sceneName] as Array) if (String(item[1]).indexOf("踢馆") == 0) tiguan = String(item[2]);
         if (tiguan != null)
         {
            btn.addEventListener(MouseEvent.CLICK, function(e:MouseEvent):void
            {
               e.stopPropagation();
               TaskEventDispatcher.instance.dispatchEvent(new TaskEvent(TaskEvent.ON_TASK_ACTION, {action: tiguan}));
            });
            TipsManager.getInstance().addTips(btn, "踢馆！挑战" + m[2] + "！");
         }
      }

      /**
       * 终极神殿 (a copy of 2017, without the 2012 room's activities): 幻极挑战, the entrance of the
       * 幻极 panels of December 2012 (activity121129/finalboss: its scene button btnfianlboss and its
       * entrance's code, an IResourceService of the 2012 scene, are lost; this does what the entrance
       * did: 召唤 before 幻极 is called, else 挑战), and 签到得小幻 (“进入场景【终极神殿】，点击活动面板”): 小幻
       * stands in the hall and offers both in its talk.
       */
      /**
       * 部落林地's 蔓藤 for 许愿星 (task507): 帕丁 asks for "思伍德区部落林地树上的蔓藤3根" (step 514; its walkthrough
       * of February 2012 shows the tree's vines with "这些蔓藤好像有点奇怪哦！"). The room of 2012 has lost them:
       * while the step is being done, the vines over the path at the left (RECONSTRUCTED place) give the three
       * 流星雨蔓藤 (161) at a click, as the quest scripts hand out their things (14_6, once while none are held).
       */
      private static function meteorVine(info:SceneInfo):void
      {
         var scene:SceneBase = info.scene as SceneBase;
         var ts:ITaskService = ServiceContainer.getService(ITaskService) as ITaskService;
         if (scene == null || ts == null || !ts.isUserTaskDoing(514)) return;
         var vine:Sprite = new Sprite();
         vine.name = "meteorVine";
         vine.graphics.beginFill(0xFFFFFF, 0.01);
         vine.graphics.drawEllipse(-45, -60, 90, 120);
         vine.graphics.endFill();
         vine.x = 105;
         vine.y = 150;
         vine.buttonMode = true;
         TipsManager.getInstance().addTips(vine, "这些蔓藤好像有点奇怪哦！");
         vine.addEventListener(MouseEvent.CLICK, function(e:MouseEvent):void
         {
            if (!ts.isUserTaskDoing(514)) return;
            SocketClient.instance.sendXtMessage("MaterialExtension", "14_6", {ii: 161, qt: 3});
            NewDialog.showSucceedMessage("你从树上取下了3根流星雨蔓藤！");
         });
         scene.container.addChild(vine);
      }

      /**
       * 天空大陆's 七色花 (haiwen1): the room of August 2012 takes the 彩虹预言者 (117) away when it opens and no
       * longer wires its flower (HaiWen1.initRainbow is never called), so nothing called her back; the quests of
       * 海文花园 ask for her (天空指针: "记得要用七色花才能呼唤出彩虹预言者！"). As initRainbow did: a click on the
       * flower plays it and the two prisms after it, then she stands at 265,405.
       */
      private static function rainbowFlower(info:SceneInfo):void
      {
         var scene:SceneBase = info.scene as SceneBase;
         var bg:DisplayObjectContainer = scene ? scene.backGround as DisplayObjectContainer : null;
         var flower:MovieClip = bg ? bg.getChildByName("flower") as MovieClip : null;
         if (flower == null) return;
         flower.buttonMode = true;
         var played:Boolean = false;
         var then:Function = function(mc:MovieClip, next:Function):void
         {
            if (mc == null) { next(); return; }
            mc.addFrameScript(mc.totalFrames - 1, function():void { mc.stop(); mc.addFrameScript(mc.totalFrames - 1, null); next(); });
            mc.gotoAndPlay(2);
         };
         flower.addEventListener(MouseEvent.CLICK, function(e:MouseEvent):void
         {
            if (played) return;
            played = true;
            then(flower, function():void
            {
               then(bg.getChildByName("prism1") as MovieClip, function():void
               {
                  then(bg.getChildByName("prism2") as MovieClip, function():void
                  {
                     var npc:Object = npcService();
                     if (npc != null) npc.addNpcToScene(117, 1, 0, 265, 405);
                  });
               });
            });
         });
      }

      /**
       * 名画家小屋 (yishuzhidu4) and 意想不到的相遇 (759): the room of December 2012 lost what the quest of February
       * 2012 did there. The quest's script (taskext/task759) still lays out the 螺丝起 on the toolbox (208; "工具箱上
       * 有把螺丝起" in its walkthrough) in Task763Initialler.initFindScene, but that initialler's init is empty; and
       * the room's 小屋密室 button now leads straight in, its 六芒星之锁 (HexagonGame, still in the room's file) no
       * longer shown, so 巴斯's "765_OpenDoor" opens nothing and Task765Initialler waits for "numGameSucc" in vain.
       * As initFindScene: while 763 is being done the 螺丝起 lies at 830,405 and a click picks it up (14_6, as its
       * GatherClient.collectItem); "765_OpenDoor" shows the lock, and solving it sends "numGameSucc".
       */
      private static function artistHouse(info:SceneInfo):void
      {
         listen();
         if (!houseListening)
         {
            houseListening = true;
            TaskEventDispatcher.instance.addEventListener(TaskEvent.ON_USER_TASK_ADD, function(e:TaskEvent):void
            {
               try
               {
                  if (e.params && e.params.t && int(e.params.t.taskId) == 763) screwdriver(true);
               }
               catch (err:Error) { RLog.error("scene patch screwdriver", err); }
            });
         }
         screwdriver();
      }

      private static var houseListening:Boolean;

      private static var dragonListening:Boolean;

      /** The 四大灵兽 by room: the 灵兽, where it stands, its name, its panel (ChallengePanelBaseEntrance0–3). */
      private static const FOUR_BEASTS:Object = {
         "temple10": [215, 640, 330, "青龙灵兽", 0],
         "temple17": [741, 640, 330, "朱雀灵兽", 1],
         "temple14": [624, 640, 330, "白虎灵兽", 2],
         "temple5": [388, 640, 330, "玄武灵兽", 3]
      };

      /**
       * 生肖乐园 (2012–13, zodiacpark.ts): "点击服装店中间的嘉嘉龙，选择“去生肖乐园抓亚比”，可以到达生肖乐园" (周刊 100's
       * 小南热线). The 服装店 is a copy of 2016 without it: 嘉嘉龙 stands in the shop's middle again (RECONSTRUCTED
       * place), with the words of 周刊 98's 生肖乐园 page ("我在生肖乐园等着你哦！").
       */
      private static function zodiacParkPet(info:SceneInfo):void
      {
         entryPet(info, 956, 520, 360, "嘉嘉龙", "我在生肖乐园等着你哦！",
            [["去生肖乐园抓亚比", function():void { SceneManager.getInstance().loadScene("constellationpark"); }]], "btnZodiacPark");
      }

      /**
       * 青龙堂's 龙族力量 (2011, greendragon.ts): "在青龙堂里，出现了神奇的亚比——小龙人" (its 青龙降临 panel).
       * The room is a copy of 2018 with neither of them (its handler onCup is left empty): 小龙人敖光 stands
       * by the left spring and opens his panel (the 青龙 service's showLittleDragonPanel); the right spring
       * is the 龙泉杯 (showDragonCupPanel). RECONSTRUCTED places.
       */
      private static function greenDragonHall(info:SceneInfo):void
      {
         var dragon:Function = function(f:Function):void
         {
            ServiceContainer.instance.tryGetService(IGreenDragonService, function(s:IGreenDragonService, o:Object):void { f(s); });
         };
         scenePet(info, 271, 150, 330, "小龙人敖光", function():void
         {
            dragon(function(s:IGreenDragonService):void { s.showLittleDragonPanel(); });
         }, "btnLittleDragon");
         panelSpot(info, new Rectangle(790, 280, 150, 90), "龙泉杯", function():void
         {
            dragon(function(s:IGreenDragonService):void { s.showDragonCupPanel(); });
         }, "DragonCup");
      }

      /**
       * The way back to 灵兽宫 from the halls its doors lead to (the copies of 2018: 玄武堂, 青龙堂, 寒冰王座, 烈焰宝塔,
       * 灵兽圣殿). Their et1 lies off the room (below it, 烈焰宝塔's above): the later client scrolled the room, the
       * 2013 one does not, and a player could not walk back. Drawn over the near edge of the floor (RECONSTRUCTED
       * places), with the key each et1 sends: x, y, width, height, key.
       */
      private static const BEAST_BACK:Object = {
         temple10: [400, 500, 160, 60, "fromtemple10"],
         temple14: [400, 500, 160, 60, "temple14totemple6"],
         temple17: [220, 440, 200, 80, "fromtemple17"],
         temple5: [400, 500, 160, 60, "fromtemple5"],
         temple18: [420, 500, 160, 60, "default"]
      };

      private static function beastHallBack(info:SceneInfo):void
      {
         var b:Array = BEAST_BACK[info.sceneName] as Array;
         if (b != null) spot(info, new Rectangle(b[0], b[1], b[2], b[3]), "temple6", b[4], "灵兽宫");
      }

      /** The way from each 灵兽's hall to its own way's room: x, y, width, height, room, key, name. */
      private static const BEAST_WAYS:Object = {
         temple10: [50, 290, 150, 80, "temple11", "default", "青龙宝殿"],
         temple14: [30, 360, 150, 80, "temple13", "tem14to13", "雪人村落"],
         temple17: [0, 230, 120, 170, "temple16", "fromtemple17", "赤羽道场"],
         temple5: [30, 290, 150, 80, "temple4", "default", "玄武大道"]
      };

      private static function fourBeast(info:SceneInfo):void
      {
         var b:Array = FOUR_BEASTS[info.sceneName] as Array;
         if (b == null) return;
         scenePet(info, int(b[0]), Number(b[1]), Number(b[2]), String(b[3]), function():void
         {
            SimpleCustomLoader.loadSingleResource("activityres/activity120906/fourmonsterchallenge",
               "mmo.activity120906.fourmonsterchallenge.ChallengePanelBaseEntrance" + b[4], LoadingSpriteType.DIALOG_WITHOUT_CANCLE,
               "正在加载……", function(panel:*):void { panel.showPanel(); });
         }, "btnFourBeast");
      }

      /** 夜影之渊's standing 黑炎龙 goes when 白夜山·夜影之渊 (3362) is taken there. */
      private static function blackDragonAside():void
      {
         if (dragonListening) return;
         dragonListening = true;
         TaskEventDispatcher.instance.addEventListener(TaskEvent.ON_USER_TASK_ADD, function(e:TaskEvent):void
         {
            try
            {
               if (!e.params || !e.params.t || int(e.params.t.taskId) != 3362) return;
               var info:SceneInfo = SceneManager.getInstance().loadedSceneInfo;
               var scene:SceneBase = info == null ? null : info.scene as SceneBase;
               if (scene == null || scene.container == null) return;
               var pet:DisplayObject = scene.container.getChildByName("btnBlackDragon");
               if (pet != null) scene.container.removeChild(pet);
            }
            catch (err:Error) { RLog.error("scene patch 黑炎龙", err); }
         });
      }

      /** added: the step was just added (the task service may not count it as being done yet). */
      private static function screwdriver(added:Boolean = false):void
      {
         var info:SceneInfo = SceneManager.getInstance().loadedSceneInfo;
         var scene:SceneBase = info ? info.scene as SceneBase : null;
         var ts:ITaskService = ServiceContainer.getService(ITaskService) as ITaskService;
         if (scene == null || ts == null || info.sceneName != "yishuzhidu4" || !(added || ts.isUserTaskDoing(763))) return;
         if (scene.foreGround.getChildByName("item_208") != null) return;
         var cls:String = "mmo.task759.Screwdriver";
         var item:Sprite = null;
         try
         {
            if (ApplicationDomain.currentDomain.hasDefinition(cls)) item = new (ApplicationDomain.currentDomain.getDefinition(cls) as Class)() as Sprite;
         }
         catch (e0:Error) {}
         if (item == null)
         {
            item = new Sprite();
            item.graphics.beginFill(0xFFFFFF, 0.01);
            item.graphics.drawEllipse(-30, -20, 60, 40);
            item.graphics.endFill();
         }
         item.name = "item_208";
         item.x = 830;
         item.y = 405;
         item.buttonMode = true;
         TipsManager.getInstance().addTips(item, "螺丝起");
         item.addEventListener(MouseEvent.CLICK, function(e:MouseEvent):void
         {
            e.stopImmediatePropagation();
            if (item.parent) item.parent.removeChild(item);
            SocketClient.instance.sendXtMessage("MaterialExtension", "14_6", {ii: 208, qt: 1});
            NewDialog.showSucceedMessage("你在工具箱上找到了一把螺丝起！");
         });
         scene.foreGround.addChild(item);
         RLog.log("scene patch: 螺丝起 laid out" + (getQualifiedClassName(item).indexOf("Screwdriver") >= 0 ? "" : " (as a hotspot)"));
      }

      /**
       * 初入艺术之都 (729) in the 家具店: its script lays the WELCOME横幅 (task729 hengfu2) at 750,380, inside the button
       * of the room's lift of December 2012 (btnLadder, 702–919 across the stage), and the 电子屏风 (pingfeng2) at
       * 500,450, under the 彩虹泡泡珠 table, which take the clicks. While the step is being done they lie on free
       * floor nearby (650,380 and 440,380).
       */
      /**
       * 魔力工坊 while 理想职业-机工魔导师 (300) is being done: its script (taskext/task300, moved here from the 家具店)
       * has its own 罗伯特 (70, under his 滑轮, then by the 科技组装机); the room's 罗伯特 of 联盟建设 (105) stands aside
       * until the quest is done (RECONSTRUCTED).
       */
      private static function robertsWorkshop(info:SceneInfo):void
      {
         var ts:ITaskService = ServiceContainer.getService(ITaskService) as ITaskService;
         var npcs:ITaskNpcService = ServiceContainer.getService(ITaskNpcService) as ITaskNpcService;
         // 罗伯特's rescue (task300 HuaLunInteract, 301): its 绳子 (rope) lies at the foot of the room, under the 2013
         // control bar's 组队 button, where it cannot be dragged: lifted just above the bar once the script puts it there
         // (the quest may be begun just as the room comes: looked for whatever it shows now).
         var tries:int = 0;
         var lift:Function = function(e:Event):void
         {
            var rope:DisplayObject = SceneManager.getInstance().loadedSceneInfo == info ? find(info.scene, "rope", 4) : null;
            if (rope == null && ++tries < 24 * 30) return;
            info.scene.removeEventListener(Event.ENTER_FRAME, lift);
            if (rope == null || rope.stage == null) return;
            var below:Number = rope.getBounds(rope.stage).bottom - 480;
            if (below > 0) rope.y -= below;
         };
         info.scene.addEventListener(Event.ENTER_FRAME, lift);
         if (ts == null || npcs == null || !ts.isUserTaskDoing(300)) return;
         npcs.removeNpcFromScene(105);
         var done:Function = function(e:TaskEvent):void
         {
            if (SceneManager.getInstance().loadedSceneInfo != info)
            {
               TaskEventDispatcher.instance.removeEventListener(TaskEvent.ON_USER_TASK_FINISH, done);
               return;
            }
            if (e.params == null || e.params.t == null || int(e.params.t.taskId) != 300) return;
            TaskEventDispatcher.instance.removeEventListener(TaskEvent.ON_USER_TASK_FINISH, done);
            npcs.addNpcToScene(105, 1, 0, 350, 200);
         };
         TaskEventDispatcher.instance.addEventListener(TaskEvent.ON_USER_TASK_FINISH, done);
      }

      /**
       * 理想职业-太空料理师's oven (taskext/task315, made for the 飞碟美食塔 of 2010): one of its four stones (stone4)
       * lies where the room of 2011 has its plants over the players (the layer "overlap"), and the bar below: while
       * that step (319) is being done the plants take no clicks.
       */
      private static function jamiesOven(info:SceneInfo):void
      {
         var ts:ITaskService = ServiceContainer.getService(ITaskService) as ITaskService;
         var over:DisplayObjectContainer = find(info.scene, "overlap", 3) as DisplayObjectContainer;
         if (ts == null || over == null) return;
         var update:Function = function(e:* = null):void
         {
            if (SceneManager.getInstance().loadedSceneInfo != info)
            {
               TaskEventDispatcher.instance.removeEventListener(TaskEvent.ON_USER_TASK_ADD, update);
               TaskEventDispatcher.instance.removeEventListener(TaskEvent.ON_USER_TASK_FINISH, update);
               return;
            }
            var free:Boolean = !ts.isUserTaskDoing(319);
            over.mouseEnabled = free;
            over.mouseChildren = free;
         };
         TaskEventDispatcher.instance.addEventListener(TaskEvent.ON_USER_TASK_ADD, update);
         TaskEventDispatcher.instance.addEventListener(TaskEvent.ON_USER_TASK_FINISH, update);
         update();
      }

      /**
       * 制衣间 while 理想职业-星际艺人 (326) is being done: its script (taskext/task326, moved here from the 服装店 of 2010,
       * which was wider) has its own 妮可 (71); the room's 妮可 of 联盟建设 (106) stands aside until the quest is done,
       * and the 服装's things, laid out for the 2010 room (x 690–1100), are moved left to stand in this one
       * (taskGround, RECONSTRUCTED place).
       */
      private static function nicolesStudio(info:SceneInfo):void
      {
         var ts:ITaskService = ServiceContainer.getService(ITaskService) as ITaskService;
         var npcs:ITaskNpcService = ServiceContainer.getService(ITaskNpcService) as ITaskNpcService;
         var scene:AbstractScene = info.scene as AbstractScene;
         if (scene != null) scene.taskShift = -NICOLE_SHIFT;
         if (ts == null || npcs == null || !ts.isUserTaskDoing(326)) return;
         npcs.removeNpcFromScene(106);
         var done:Function = function(e:TaskEvent):void
         {
            if (SceneManager.getInstance().loadedSceneInfo != info)
            {
               TaskEventDispatcher.instance.removeEventListener(TaskEvent.ON_USER_TASK_FINISH, done);
               return;
            }
            if (e.params == null || e.params.t == null || int(e.params.t.taskId) != 326) return;
            TaskEventDispatcher.instance.removeEventListener(TaskEvent.ON_USER_TASK_FINISH, done);
            npcs.addNpcToScene(106, 1, 0, 430, 290);
         };
         TaskEventDispatcher.instance.addEventListener(TaskEvent.ON_USER_TASK_FINISH, done);
      }

      private static const NICOLE_SHIFT:Number = 300;

      private static function shopThings(info:SceneInfo):void
      {
         var scene:SceneBase = info.scene as SceneBase;
         var ts:ITaskService = ServiceContainer.getService(ITaskService) as ITaskService;
         if (scene == null || ts == null || !ts.isUserTaskDoing(745)) return;
         var until:int = getTimer() + 15000;
         var moved:int = 0;
         var look:Function = function(e:Event):void
         {
            var c:DisplayObjectContainer = scene.container as DisplayObjectContainer;
            var done:Boolean = getTimer() > until || SceneManager.getInstance().loadedSceneInfo != info;
            for (var i:int = 0; !done && c != null && i < c.numChildren; i++)
            {
               var d:DisplayObject = c.getChildAt(i);
               var cn:String = getQualifiedClassName(d);
               if (cn.indexOf("hengfu2") >= 0 && d.x > 700) d.x = 650;
               else if (cn.indexOf("pingfeng2") >= 0 && d.y > 420) { d.x = 440; d.y = 380; }
               else continue;
               moved++;
            }
            if (moved >= 2) done = true;
            if (done) scene.removeEventListener(Event.ENTER_FRAME, look);
         };
         scene.addEventListener(Event.ENTER_FRAME, look);
      }

      /**
       * 达斯特要塞 (aolafight1, the 奥拉大战纪念馆 of December 2012) and 成为特别行动侦察队 (928): step 930's script
       * (Task930Initialler) shoots at the room's gate (backGround "mcgate") while the 哨岗's lights sweep, then asks
       * for the password; the room of December 2012 has no such gate, and the script stops at it (#1009). While 930
       * is being done a gate stands over the room's way to 要塞一层 (et2, 810,215; the script's own mask covers
       * 780–930 × 210–410), named so the script finds it.
       */
      private static function fortressGate(info:SceneInfo):void
      {
         var scene:SceneBase = info.scene as SceneBase;
         var ts:ITaskService = ServiceContainer.getService(ITaskService) as ITaskService;
         if (scene == null || ts == null || !ts.isUserTaskDoing(930)) return;
         var bg:DisplayObjectContainer = scene.backGround as DisplayObjectContainer;
         if (bg == null || bg.getChildByName("mcgate") != null) return;
         var gate:MovieClip = new MovieClip();
         gate.name = "mcgate";
         gate.graphics.lineStyle(3, 0xFF4040, 0.8);
         gate.graphics.beginFill(0xFF2020, 0.18);
         gate.graphics.drawRoundRect(0, 0, 130, 190, 18, 18);
         gate.graphics.endFill();
         gate.x = 790;
         gate.y = 215;
         TipsManager.getInstance().addTips(gate, "要塞大门");
         bg.addChild(gate);
      }

      /**
       * 达斯特要塞 (aolafight2) and 奥拉星反击战 (938): step 942's script (Task938Aolafight2Initialler) takes the room's
       * door (Aolafight2.GetDoor()) for a MovieClip, but the room of December 2012 (the 奥拉大战纪念馆) gives a
       * SimpleButton; its init stops there (#1009) before it listens for "loadGame" and the game's "pigboatwin". As
       * the script: "loadGame" opens 海底大作战 (gamePigBoat) while 942 is being done, and winning it ends the step.
       */
      private static function seaBase():void
      {
         listen();
         if (seaListening) return;
         seaListening = true;
         TaskEventDispatcher.instance.addEventListener("pigboatwin", function(e:Event):void
         {
            var ts:ITaskService = ServiceContainer.getService(ITaskService) as ITaskService;
            if (ts != null && ts.isUserTaskDoing(942)) TaskEventDispatcher.instance.dispatchEvent(new TaskEvent(TaskEvent.ON_CLIENT_STEP, {taskId: 942}));
         });
      }

      private static var seaListening:Boolean;

      /**
       * 达斯特要塞's 要塞迷宫 (aolafight8) and 奥拉大决战 (977): while 989 is being done, five right exits in a row lead on
       * to the 要塞核心 (aolafight10), and after each of the first four 菲莉 stands in the way as 芭芭拉, 贝鲁特, 维克 and
       * 小南 (the room's own talks BaBaLaTalk … XiaoNanTalk; 4399's video 奥拉大决战, January 2012); a wrong exit leads to
       * 要塞迷宫B (aolafight9), and the count starts again. The room of December 2012 goes on after one right exit
       * (Aolafight8.handleEnterEntracnce), its four talks left unused. The right exit is the one whose sign (tip1,
       * tip2) shows the clockwise 数码字符圈, frame 2, as the room's initRightEntranceNo draws it.
       */
      private static const MAZE_RIGHT:int = 5;
      private static const MAZE_TALKS:Array = [[35, "BaBaLaTalk"], [11, "BeiluteTalk"], [13, "WeikeTalk"], [43, "XiaoNanTalk"]];
      private static var mazeCount:int;

      private static function fortressMaze(info:SceneInfo):void
      {
         var bg:MovieClip = Object(info.scene).background as MovieClip;
         if (bg == null) return;
         mazeCount = 0;
         mazeExit(bg, 1);
         mazeExit(bg, 2);
      }

      private static function mazeExit(bg:MovieClip, n:int):void
      {
         // By the room's own names (Aolafight8.background.et1 …): the room's art has a second et1 below the one
         // it uses, which getChildByName would find first.
         var et:MovieClip = Object(bg)["et" + n] as MovieClip;
         if (et == null) return;
         // Before the room's own handler (priority 0), which it stops while the quest's maze is being walked.
         et.addEventListener(ClickAndHitEvent.ON_CLICK_AND_HIT, function(e:Event):void
         {
            var ts:ITaskService = ServiceContainer.getService(ITaskService) as ITaskService;
            if (ts == null || !ts.isUserTaskDoing(989)) return;
            e.stopImmediatePropagation();
            var tip:MovieClip = Object(bg)["tip" + n] as MovieClip;
            if (tip == null || tip.currentFrame != 2)
            {
               mazeCount = 0;
               SceneManager.getInstance().loadScene("aolafight9");
               return;
            }
            if (++mazeCount >= MAZE_RIGHT)
            {
               mazeCount = 0;
               SceneManager.getInstance().loadScene("aolafight10");
               return;
            }
            PlayerManager.getInstance().myPlayer.jumpTo(400, 400);
            var right:int = Math.random() < 0.5 ? 1 : 2;
            var tip1:MovieClip = Object(bg).tip1 as MovieClip;
            var tip2:MovieClip = Object(bg).tip2 as MovieClip;
            if (tip1 != null) tip1.gotoAndStop(right == 1 ? 2 : 1);
            if (tip2 != null) tip2.gotoAndStop(right == 1 ? 1 : 2);
            var t:Array = MAZE_TALKS[mazeCount - 1] as Array;
            var npc:ITaskNpcService = ServiceContainer.getService(ServiceNames.TaskNpcService) as ITaskNpcService;
            if (npc != null) npc.showNpcPanel(t[0], 989, t[1]);
         }, false, 10);
      }

      /** 挑战平台's own showLayerSelectPanel (its copy of 2014): 模拟对战's floors, not in a team. */
      /** A class of the room's own file (its document's domain; the game's own if loaded there). */
      private static function sceneClass(info:SceneInfo, cls:String):Class
      {
         try
         {
            var doc:* = Object(info).doc;
            if (doc != null && doc.loaderInfo != null && doc.loaderInfo.applicationDomain.hasDefinition(cls)) return doc.loaderInfo.applicationDomain.getDefinition(cls) as Class;
         }
         catch (e0:Error) {}
         return ApplicationDomain.currentDomain.hasDefinition(cls) ? ApplicationDomain.currentDomain.getDefinition(cls) as Class : null;
      }

      /** IYaYaLeService's panels: showActivityPanel, showAwardPanel, showExchangePanel, or showCommonPanel(panel). */
      private static function yayale(what:String, panel:String = null):void
      {
         ProgressFullSprite.show();
         ServiceContainer.instance.tryGetService("YaYaLeService", function(svc:*, o:Object = null):void
         {
            ProgressFullSprite.close();
            try
            {
               if (svc == null) return;
               if (panel != null) svc[what](panel);
               else svc[what]();
            }
            catch (e:Error) { RLog.error("伢牙乐 " + what, e); }
         });
      }

      /**
       * 伢牙乐龙年大庙会 (February 2012; server yayale.ts). The room's code (Templefair) keeps what its buttons did, but
       * its init and onJoinRoom were emptied when the activity ended: tied here as it tied them. 伢牙乐营养全席
       * (btnGame), the activity's panel (btnMainPanel), the 转盘 (btnAward), 伢牙保卫战's notice (btnDanceNotice) and
       * the three teeth (btnDance0–2: YayaDanceManager, its room variables loc0–2 and dance); while one stands on a
       * tooth or dances, the room cannot be left (Templefair.onLoadScene).
       */
      private static function templeFair(info:SceneInfo):void
      {
         listen();
         var intro:Function = function():void { yayale("showCommonPanel", "mmo.yayale.panel.Activity3IntroductionPanel"); };
         takeOver(info, "btnGame", function():void { showGame(29); });
         takeOver(info, "btnMainPanel", function():void { yayale("showActivityPanel"); });
         takeOver(info, "btnAward", function():void { yayale("showAwardPanel"); });
         takeOver(info, "btnDanceNotice", intro);
         var cls:Class = sceneClass(info, "mmo.scene.amusementpark.yayadance.YayaDanceManager");
         if (cls == null)
         {
            RLog.stub("templefair YayaDanceManager");
            return;
         }
         var dance:* = cls["instance"];
         try { dance.init(); }
         catch (e0:Error)
         {
            RLog.error("templefair dance", e0);
            return;
         }
         for (var i:int = 0; i < 3; i++)
         {
            (function(n:int):void
            {
               takeOver(info, "btnDance" + n, function():void
               {
                  try { PlayerManager.getInstance().myPlayer.stop(); } catch (e1:Error) {}
                  if (dance.isDanceing) intro();
                  else dance.setIn(n);
               });
            })(i);
         }
         var hold:Function = function(e:SceneManagerEvent):void
         {
            if (!dance.canJump) e.params.cancel = true;
         };
         var leave:Function = function(e:Event):void
         {
            SceneManager.getInstance().removeEventListener(SceneManagerEvent.UNLOAD_SCENE, leave);
            SceneManager.getInstance().removeEventListener(SceneManagerEvent.ON_LOADING_SCENE, hold);
            try
            {
               dance.dispose();
               dance.isDanceing = false;
            }
            catch (e2:Error) {}
         };
         SceneManager.getInstance().addEventListener(SceneManagerEvent.ON_LOADING_SCENE, hold);
         SceneManager.getInstance().addEventListener(SceneManagerEvent.UNLOAD_SCENE, leave);
      }

      /**
       * QQ星酸牛奶飞行棋 (QQ星酸牛奶乐园, 2011; server planechess.ts). The room's code (MilkPark) keeps the table's
       * handling, but its onJoinRoom was emptied when the event ended, and the panels it showed before a seat was taken
       * (game/planechesspanel's PlaneChessPanelSmall and PlaneChessPanel, its help, gift and 排行榜) are lost with that
       * file's first weeks: the seats (plane<table><players><seat>) go straight to the table as its onCofirm did, with
       * IMultiplayerGameService's waiting frame and then the game (game/planechess), and 离开 back to 星光游乐场.
       * The 电脑 players' names come with their seats (the server's onGameTableUpdated nick).
       */
      private static function milkPark(info:SceneInfo):void
      {
         var svc:* = null;
         var seat:DisplayObject = null;
         var framed:Boolean = false;
         var playing:Boolean = false;
         var bg:DisplayObjectContainer = find(info.scene, "background", 2) as DisplayObjectContainer;
         takeOver(info, "leaveBtn", function():void { SceneManager.getInstance().loadScene("amusementpark", "milkToAmuse"); });
         // 迪士尼大奖名单 (MilkPark.onBigPrize: the surviving PlaneChessBigPrize); 玩法 and 排行榜 opened lost panels.
         takeOver(info, "btnBigPrize", function():void
         {
            ResScheduler.getResource("game/planechesspanel", function(p:*):void
            {
               if (p is DisplayObject) ModalDialogManager.getInstance().addModalDialog(p as DisplayObject);
            }, "mmo.game.planechesspanel.PlaneChessBigPrize");
         });
         takeOver(info, "btnIntro", soon);
         takeOver(info, "btnRank", soon);
         var table:Function = function():String { return seat.name.substr(0, seat.name.length - 1); };
         var setFrame:Function = function():void
         {
            var t:Object = svc.getTables[table()];
            if (t == null) return;
            var players:Array = t.players as Array;
            for (var k:int = 0; k < players.length; k++) svc.frame_SetName(players[k] != null ? players[k] : "", k);
         };
         var walkAway:Function = function(e:Event = null):void
         {
            playing = framed = false;
            try { if (seat != null) PlayerManager.getInstance().myPlayer.walkTo(seat.x, seat.y + 30); } catch (e0:Error) {}
         };
         var nicks:Function = function(e:SocketClientEvent):void
         {
            if (e.params == null || !e.params.nick) return;
            try { (ServiceContainer.getService("UserNameManager") as Object).setNickName(String(e.params.user), String(e.params.nick)); }
            catch (e1:Error) {}
         };
         var updated:Function = function(e:Event):void
         {
            var p:Object = Object(e).params;
            if (seat != null && framed && p != null && p.table == table()) setFrame();
         };
         var joined:Function = function(e:Event):void
         {
            var me:* = PlayerManager.getInstance().myPlayer;
            var sit:Function = function(e2:Event):void
            {
               me.removeEventListener(MovableEvent.ARRIVED, sit);
               try { new ActionHelper().doAction(["rddn", "lddn", "rudn", "rddn"][int(seat.name.charAt(seat.name.length - 1))], me); } catch (e3:Error) {}
            };
            me.addEventListener(MovableEvent.ARRIVED, sit);
            me.walkTo(seat.x, seat.y + 10);
            var t:String = table();
            svc.frame_NewAndShow(int(t.charAt(t.length - 1)));
            framed = true;
            setFrame();
         };
         var refused:Function = function(e:Event):void
         {
            NewDialog.showFailMessage("这个位置已经有人，请换个位置");
            walkAway();
         };
         var full:Function = function(e:Event):void
         {
            if (playing) return;
            playing = true;
            framed = false;
            try { svc.frame_dispose(); } catch (e4:Error) {}
            ResScheduler.getResource("game/planechess", function(doc:*):void {});
         };
         var closed:Function = function(e:Event):void
         {
            framed = false;
            svc.exitTable();
            walkAway();
         };
         var over:Function = function(e:Event):void { playing = false; };
         var hit:Function = function(e:Event):void
         {
            if (svc == null || svc.myRole != 0 || inTeam("组队状态不能进行游戏")) return;
            seat = e.currentTarget as DisplayObject;
            var t:String = table();
            var at:int = int(seat.name.charAt(seat.name.length - 1));
            if (svc.canJoinGame(t, at)) svc.joinGame(t, at);
            else refused(null);
         };
         var seats:Array = [];
         for (var i:int = 0; bg != null && i < bg.numChildren; i++)
         {
            var c:InteractiveObject = bg.getChildAt(i) as InteractiveObject;
            if (c == null || !/^plane\d\d\d$/.test(c.name)) continue;
            seats.push(c);
            c.addEventListener(ClickAndHitEvent.ON_CLICK_AND_HIT, hit);
            ClickAndHitHelper.instance.registerTarget(c, true, 10);
         }
         SocketClient.instance.addEventListener("onGameTableUpdated", nicks, false, 100);
         ServiceContainer.instance.tryGetService("MultiplayerGameService", function(s:*, o:Object = null):void
         {
            if (s == null || SceneManager.getInstance().loadedSceneInfo != info) return;
            svc = s;
            svc.initGameRoom("PlaneChess");
            svc.addEventListener("onTableUpdated", updated);
            svc.addEventListener("onJoinTableSuccess", joined);
            svc.addEventListener("onJoinTableError", refused);
            svc.addEventListener("onTableFull", full);
            svc.addEventListener("onCloseMultiPlayerFrame", closed);
            svc.addEventListener("onLeaveGame", walkAway);
            svc.addEventListener("onGameOver", over);
            svc.getTableList();
         });
         var leave:Function = function(e:Event):void
         {
            SceneManager.getInstance().removeEventListener(SceneManagerEvent.UNLOAD_SCENE, leave);
            SocketClient.instance.removeEventListener("onGameTableUpdated", nicks);
            for each (var st:InteractiveObject in seats) ClickAndHitHelper.instance.remove(st);
            if (svc == null) return;
            for each (var ev:Array in [["onTableUpdated", updated], ["onJoinTableSuccess", joined], ["onJoinTableError", refused], ["onTableFull", full],
               ["onCloseMultiPlayerFrame", closed], ["onLeaveGame", walkAway], ["onGameOver", over]]) svc.removeEventListener(ev[0], ev[1]);
            try { svc.dispose(); } catch (e5:Error) {}
         };
         SceneManager.getInstance().addEventListener(SceneManagerEvent.UNLOAD_SCENE, leave);
      }

      private static function showVirtualFight():void
      {
         var team:ITeamService = ServiceContainer.getService(ITeamService) as ITeamService;
         if (team != null && team.getMyTeam() != null)
         {
            NewDialog.showFailMessage("组队不能挑战哦！");
            return;
         }
         ProgressFullSprite.show();
         ResScheduler.getResource("virtualfight/virtualfight", function(p:MovieClip):void
         {
            ProgressFullSprite.close();
            try { p["showPanel"](); } catch (e:Error) { RLog.error("模拟对战", e); }
         }, "mmo.virtualfight.panel.LayerSelectPanel");
      }

      private static function seaGame():void
      {
         var info:SceneInfo = SceneManager.getInstance().loadedSceneInfo;
         var ts:ITaskService = ServiceContainer.getService(ITaskService) as ITaskService;
         if (info == null || info.sceneName != "aolafight2" || ts == null || !ts.isUserTaskDoing(942)) return;
         var team:ITeamService = ServiceContainer.getService(ITeamService) as ITeamService;
         if (team != null && team.getMyTeam() != null)
         {
            NewDialog.showMessage("组队状态不能进入该场景！");
            return;
         }
         SceneManager.getInstance().loadGame("gamePigBoat");
      }

      /**
       * 巨人山脚's 伊尼 (371): the room (a later copy) keeps its bear (background.bear, 170 frames,
       * s1 … s170 with their drop) and its LovePetBearAppearHandler, which brings the bear out every
       * five minutes and, the bear clicked, starts the fight (FIGHT_WITH_RARE__PET {raceId: 371,
       * level: 20}), but no longer starts the handler: started here ("巨人山脚 每隔五分钟可以遇到它",
       * 百田's guide of April 2012), stopped as the room is left. 伊尼 is not among the room's
       * wild 亚比 (tools/data/wildpets-extra.json).
       */
      private static function bearOfYini(info:SceneInfo):void
      {
         var cls:String = "mmo.scene.giantcordillera.LovePetBearAppearHandler";
         var dom:ApplicationDomain = null;
         try
         {
            var doc:* = Object(info).doc;
            if (doc != null && doc.loaderInfo != null && doc.loaderInfo.applicationDomain.hasDefinition(cls)) dom = doc.loaderInfo.applicationDomain;
         }
         catch (e0:Error) {}
         if (dom == null && ApplicationDomain.currentDomain.hasDefinition(cls)) dom = ApplicationDomain.currentDomain;
         var bear:MovieClip = find(info.scene, "bear", 3) as MovieClip;
         if (dom == null || bear == null)
         {
            RLog.stub("giantcordillera1 伊尼's bear");
            return;
         }
         var handler:* = new (dom.getDefinition(cls) as Class)(bear);
         handler.startBearApearTimer();
         var leave:Function = function(e:Event):void
         {
            SceneManager.getInstance().removeEventListener(SceneManagerEvent.UNLOAD_SCENE, leave);
            try { handler.stopBearApearTimer(); } catch (e1:Error) {}
         };
         SceneManager.getInstance().addEventListener(SceneManagerEvent.UNLOAD_SCENE, leave);
      }

      /**
       * 水晶矿洞 (aixiscene5) in 神秘的水晶矿洞 (582): its 炎冰灯 have gone out ("水晶矿洞中的炎冰灯突然间全部灭掉了",
       * 查德: "矿洞里面的炎冰灯需要利用你的光能脉冲才能点燃"). The room of March 2012 has its two lamps lit and no
       * darkness, and the quest's script only answers what lighting them did: "140_583_showMovie" (the
       * footprints) and "141_586_showMovie" (雪雾怪 comes out). RECONSTRUCTED after 4399's video of the quest
       * (神秘的水晶矿洞): the room is dark but where the player comes in; at 583 the right lamp, hit with the
       * 光能射线 (card 1), lights the right of the room and the footprints show; at 586 the left one lights
       * the rest and brings 雪雾怪 out. The lit parts and the lamps are where the video and the room have them.
       */
      private static function crystalMine(info:SceneInfo):void
      {
         var ts:ITaskService = ServiceContainer.getService(ServiceNames.TaskService) as ITaskService;
         var shoot:IShootService = ServiceContainer.getService(IShootService) as IShootService;
         if (ts == null || shoot == null || info.scene == null) return;
         var stage:int = ts.isUserTaskDoing(583) ? 1 : (ts.isUserTaskDoing(584) || ts.isUserTaskDoing(585) || ts.isUserTaskDoing(586)) ? 2 : 0;
         if (stage == 0) return;
         var scene:Sprite = info.scene as Sprite;
         var dark:Shape;
         var lamp:Sprite = new Sprite();
         // (A new shape each time: a filtered shape drawn again is not shown again under Ruffle.)
         var darken:Function = function(n:int):void
         {
            var at:int = dark != null && dark.parent == scene ? scene.getChildIndex(dark) : scene.numChildren;
            if (dark != null && dark.parent != null) dark.parent.removeChild(dark);
            dark = null;
            if (n == 0) return;
            dark = new Shape();
            dark.graphics.beginFill(0x000000, 0.95);
            dark.graphics.drawRect(-200, -200, 1400, 1000);
            // (The ellipse drawn in the same fill is a hole in it.)
            if (n == 1) dark.graphics.drawEllipse(790 - 200, 290 - 175, 400, 350);
            else dark.graphics.drawEllipse(640 - 440, 330 - 310, 880, 620);
            dark.graphics.endFill();
            dark.filters = [new BlurFilter(80, 80, 2)];
            scene.addChildAt(dark, Math.min(at, scene.numChildren));
         };
         darken(stage);
         var lampAt:Point = stage == 1 ? new Point(880, 130) : new Point(598, 127);
         var step:int = stage == 1 ? 583 : 586;
         var target:TargetInfo;
         lamp.graphics.beginFill(0xFFFFFF, 0);
         lamp.graphics.drawRect(-35, -45, 70, 90);
         lamp.graphics.endFill();
         lamp.name = "lamp";
         TipsManager.getInstance().addTips(lamp, "炎冰灯");
         var onBump:Function = function(e:ShootServiceEvent):void
         {
            var si:ShootInfo = e.params.shootInfo as ShootInfo;
            if (e.params.targetInfo != target || si == null || si.from != SocketClient.instance.myUserName || si.cardId != 1) return;
            if (!ts.isUserTaskDoing(step)) return;
            shoot.removeEventListener(ShootServiceEvent.onBump, onBump);
            shoot.removeTarget(ShootTargetTypes.Others, "lamp" + step);
            if (lamp.parent != null) lamp.parent.removeChild(lamp);
            darken(step == 583 ? 2 : 0);
            TaskEventDispatcher.instance.dispatchEvent(new TaskEvent(TaskEvent.ON_TASK_ACTION, {action: step == 583 ? "140_583_showMovie" : "141_586_showMovie"}));
         };
         // At 584 and 585 the right of the room stays lit; the left lamp is to be hit only at 586.
         var arm:Function = function():void
         {
            if (lamp.parent != null || !ts.isUserTaskDoing(step)) return;
            lamp.x = lampAt.x;
            lamp.y = lampAt.y;
            target = new TargetInfo(lamp, "lamp" + step, ShootTargetTypes.Others, lampAt);
            scene.addChild(lamp);
            shoot.registerDefaultTarget(target);
            shoot.addEventListener(ShootServiceEvent.onBump, onBump);
         };
         arm();
         // 586 reached in the room (飞天犬 gone): its lamp then.
         var onStep:Function = function(e:TaskEvent):void
         {
            if (step == 583 && !ts.isUserTaskDoing(583) && lamp.parent == null)
            {
               step = 586;
               lampAt = new Point(598, 127);
            }
            arm();
         };
         TaskEventDispatcher.instance.addEventListener(TaskEvent.ON_USER_TASK_FINISH, onStep);
         TaskEventDispatcher.instance.addEventListener(TaskEvent.ON_USER_TASK_ADD, onStep);
         var leave:Function = function(e:Event):void
         {
            SceneManager.getInstance().removeEventListener(SceneManagerEvent.UNLOAD_SCENE, leave);
            TaskEventDispatcher.instance.removeEventListener(TaskEvent.ON_USER_TASK_FINISH, onStep);
            TaskEventDispatcher.instance.removeEventListener(TaskEvent.ON_USER_TASK_ADD, onStep);
            shoot.removeEventListener(ShootServiceEvent.onBump, onBump);
            shoot.removeTarget(ShootTargetTypes.Others, "lamp583");
            shoot.removeTarget(ShootTargetTypes.Others, "lamp586");
         };
         SceneManager.getInstance().addEventListener(SceneManagerEvent.UNLOAD_SCENE, leave);
      }

      /** 名画家小屋's 六芒星之锁 (the room's HexagonGame): solved, it sends "numGameSucc" for 759's script. */
      private static function hexagonLock():void
      {
         var info:SceneInfo = SceneManager.getInstance().loadedSceneInfo;
         if (info == null || info.sceneName != "yishuzhidu4" || info.scene == null) return;
         var cls:String = "mmo.scene.yishuzhidu.game.HexagonGame";
         var dom:ApplicationDomain = ApplicationDomain.currentDomain;
         try
         {
            var doc:* = Object(info).doc;
            if (doc != null && doc.loaderInfo != null && doc.loaderInfo.applicationDomain.hasDefinition(cls)) dom = doc.loaderInfo.applicationDomain;
         }
         catch (e0:Error) {}
         if (!dom.hasDefinition(cls))
         {
            RLog.stub("yishuzhidu4 HexagonGame");
            return;
         }
         var game:* = new (dom.getDefinition(cls) as Class)();
         game.addEventListener("onGameSucc", function(e:Event):void
         {
            try { game.dispose(); } catch (e1:Error) {}
            CommonEventDispatcher.instance.dispatchEvent(new Event("numGameSucc"));
         });
         game.showPanel();
      }

      private static function finalTemple(info:SceneInfo):void
      {
         // 幻极 and 小幻 stand in the hall, each the way into its own (RECONSTRUCTED places), without
         // words: a click on 幻极 opens 幻极挑战 (its summon until it is called), one on 小幻 签到得小幻.
         scenePet(info, 1328, FINAL_BOSS_AT[0], FINAL_BOSS_AT[1], "幻极", showFinalBoss, "btnFinalBoss");
         scenePet(info, 1292, 330, 420, "小幻", showXiaoHuan, "btnXiaoHuanSign");
         if (!finalListening)
         {
            finalListening = true;
            // The panels ask for the entrance again (the summon's end, the 挑战 won): it opens what comes next.
            CommonEventDispatcher.instance.addEventListener("mmo.activity121129.finalboss.entrance.DocClass", function(e:*):void { showFinalBoss(); });
         }
      }

      private static var finalListening:Boolean;
      /** Where 幻极 stands in 终极神殿 (huanfinal). */
      private static const FINAL_BOSS_AT:Array = [470, 335];

      /**
       * 天启神界's 白皇殿, 龙皇殿, 雀皇殿 and 玄皇殿 (copies of 2016 and after, whose tiles of 2014 are gone): 天启四皇
       * (activity140808/tianqisihuang, the hub of the four 皇 and their 究极灵兽) and the room's own 皇's
       * challenge, 白皇挑战 (whitekingchallenge: its first film, then its panel, as the room's tile did),
       * 龙皇挑战 (activity140822/dragonkingchallenge) or 雀皇紫辰 (activity140912/undeadbird) with 红莲羽朱雀's
       * 究极进化 (rosefinchsuperevolutionfight) or 玄皇挑战 (activity140926/xhtz) with 断海流玄武's
       * (superturtle). The room's 皇 stands in its hall and offers them in its talk (RECONSTRUCTED place and
       * words).
       */
      private static function sihuang(info:SceneInfo):void
      {
         var hub:Array = ["天启四皇", function():void
         {
            Panel_Helper.loadResAndShow("activityres/activity140808/tianqisihuang/tianqisihuang", "mmo.activity140808.tianqisihuang.TianQiSiHuangDocClass");
         }];
         if (info.sceneName == "apocalypse5") entryPet(info, 2203, 640, 430, "白皇星焰", "我是白皇星焰，天启四皇之一！想要得到我的认可，就来白皇挑战吧！",
            [["白皇挑战", function():void
            {
               var h:SceneItemClickHandler = new SceneItemClickHandler("bhjl_0808", SocketClient.instance.myUserName);
               h.setFirstMovieResInfo(new ResourceObject("activityres/activity140808/whitekingchallenge/wkc_firstmovie", "mmo.activity140808.whitekingchallenge_res.movie.FirstMovie"));
               h.setMovieEndPanelInfo(new ResourceObject("activityres/activity140808/whitekingchallenge/wkc_main", "mmo.activity140808.whitekingchallenge.WKC_Main"));
               h.execute();
            }], ["重生的星瞬", function():void
            {
               // 重生的星瞬 (October 2014): 白皇星焰's brother 幻尊星瞬 brought back (its tile is lost).
               Panel_Helper.loadResAndShow("activityres/activity141024/rebornstarmoment/rbsm_main", "mmo.activity141024.rebornstarmoment.RBSM_Main");
            }], hub], "btnWhiteKing");
         else if (info.sceneName == "apocalypse7")
         {
            entryPet(info, 2224, 640, 430, "龙皇辉斗", "我是龙皇辉斗，天启四皇之一！来接受龙皇挑战吧！青龙的究极进化，也在等着你！",
               [["龙皇挑战", function():void
               {
                  Panel_Helper.loadResAndShow("activityres/activity140822/dragonkingchallenge/dragonkingchallenge", "mmo.activity140822.dragonkingchallenge.DragonKingMainPanel");
               }], ["凌天霸青龙", function():void
               {
                  // 凌天霸青龙's 究极进化 (August 2014): shown by showPanelByData (it loads its art first), as
                  // 天启四皇's 去获得 opens it.
                  SimpleCustomLoader.loadSingleResource("activityres/activity140822/ultimatebluedragon/ultimatebluedragon_doc", "mmo.activity140822.ultimatebluedragon.panel.UBDragon_MainPanel", LoadingSpriteType.DIALOG, "请稍等……", function(p:*):void
                  {
                     p.showPanelByData({});
                  });
               }], hub], "btnDragonKing");
         }
         else if (info.sceneName == "apocalypse12")
         {
            entryPet(info, 2273, 640, 430, "玄皇耀凌", "我是玄皇耀凌，天启四皇之一！唤醒三大元素，来玄皇挑战吧！玄武的究极进化也在这里哦！",
               [["玄皇挑战", function():void
               {
                  Panel_Helper.loadResAndShow("activityres/activity140926/xhtz/xhtz", "mmo.activity140926.xhtz.XhtzDocClass");
               }], ["断海流玄武", function():void
               {
                  Panel_Helper.loadResAndShow("activityres/activity140926/superturtle/superturtlepanel", "mmo.activity140926.superturtle.ST_Main");
               }], hub], "btnXuanHuang");
         }
         else
         {
            entryPet(info, 2259, 640, 430, "雀皇紫辰", "我是雀皇紫辰，天启四皇之一！解开四大封印来挑战我吧！朱雀的究极进化也在这里哦！",
               [["雀皇紫辰", function():void
               {
                  Panel_Helper.loadResAndShow("activityres/activity140912/undeadbird/undeadbird", "mmo.activity140912.undeadbird.main.UnDeadBirdMain");
               }], ["红莲羽朱雀", function():void
               {
                  Panel_Helper.loadResAndShow("activityres/activity140912/rosefinchsuperevolutionfight/rosefinchsuperevolutionfight_as", "mmo.activity140912.rosefinchsuperevolutionfight.RosefinchSuperEvolutionFight");
               }], hub], "btnUnDeadBird");
         }
      }

      private static function showFinalBoss():void
      {
         var on:Function = function(e:SocketClientEvent):void
         {
            SocketClient.instance.removeEventListener("20121130final_call1", on);
            if (int(e.params.result) == 0) Panel_Helper.loadResAndShow("activityres/activity121129/finalboss/summon", "mmo.activity121129.huanfinalsummon.SummonMainPanel");
            else Panel_Helper.loadResAndShow("activityres/activity121129/finalboss/huanfinalchallenge", "mmo.activity121129.huanfinalchallenge.HFChallengeMainPanel");
         };
         SocketClient.instance.addEventListener("20121130final_call1", on);
         SocketClient.instance.sendXtMessage("PeriodicActiveExtension", "20121130final_call1", {});
      }

      private static function showXiaoHuan():void
      {
         Panel_Helper.loadResAndShow("activityres/activity121115/xiaohuan/xiaohuan", "mmo.activity121115.xiaohuan.XiaoHuanPanel");
      }

      /** The openers of the choices of the talk now shown (entryTalk), by number. */
      private static var entries:Array = [];

      /**
       * A 亚比 standing in a room whose activities have lost their way in (the later copies of the rooms
       * dropped their tiles, or what opened them is lost): clicked, it talks, and its talk's choices open
       * them, as the NPCs' talks offer theirs. choices: [words of the choice, the opener]. RECONSTRUCTED:
       * the 亚比 (the activity's own), its place and its words.
       */
      /** 双生机甲's hub (activity140116/twinmecha/twinmechamain): 0 plays 擎空's first film once, as its panels open it. */
      private static function twinMechaHub(index:int):void
      {
         SimpleCustomLoader.loadSingleResource("activityres/activity140116/twinmecha/twinmechamain", "mmo.activity140116.twinmecha.MainPanel",
            LoadingSpriteType.DIALOG_WITHOUT_CANCLE, "正在加载……", function(panel:*):void { panel.showPanelByData(index); });
      }

      /**
       * A film the first time (key and the player's name, LocalStore), then `then`: the film a MovieClip that ends on its
       * last frame or its btnclose (跳过动画).
       */
      private static function filmOnce(key:String, url:String, cls:String, then:Function):void
      {
         var seen:Boolean = true;
         try { seen = Boolean(LocalStore.getValue(key + SocketClient.instance.myUserName)); } catch (e:Error) {}
         if (seen)
         {
            then();
            return;
         }
         try { LocalStore.setValue(key + SocketClient.instance.myUserName, true); } catch (e2:Error) {}
         SimpleCustomLoader.loadSingleResource(url, cls, LoadingSpriteType.DIALOG_WITHOUT_CANCLE, "正在加载……", function(film:MovieClip):void
         {
            var done:Boolean = false;
            // A film of pages, one a frame, its timeline stopped only at the first (下一页 / 上一页 / 关闭: btnnext,
            // btnback, btnclose; 风暴龙's): the buttons turn the pages, 下一页 on the last or 关闭 ends it.
            if (film.getChildByName("btnnext") != null && film.totalFrames <= 12)
            {
               film.gotoAndStop(1);
               film.addEventListener(MouseEvent.CLICK, function(e:MouseEvent):void
               {
                  var n:String = String(e.target.name);
                  if (n == "btnnext" && film.currentFrame < film.totalFrames) film.gotoAndStop(film.currentFrame + 1);
                  else if (n == "btnback" && film.currentFrame > 1) film.gotoAndStop(film.currentFrame - 1);
                  else if ((n == "btnnext" || n == "btnclose") && !done)
                  {
                     done = true;
                     ModalDialogManager.getInstance().removeModalDialog(film);
                     then();
                  }
               });
               ModalDialogManager.getInstance().addModalDialogWithChangLayer(film, AlignType.NONE, PanelEffect.NONE, true, 0, 0);
               return;
            }
            var end:Function = function():void
            {
               if (done) return;
               done = true;
               film.stop();
               ModalDialogManager.getInstance().removeModalDialog(film);
               then();
            };
            film.addFrameScript(film.totalFrames - 1, end);
            film.addEventListener(MouseEvent.CLICK, function(e:MouseEvent):void
            {
               // 关闭 / 跳过: btnclose (风暴龙's), btnClose (绝版狂欢's).
               if (String(e.target.name).toLowerCase() == "btnclose") end();
            });
            film.gotoAndPlay(1);
            ModalDialogManager.getInstance().addModalDialogWithChangLayer(film, AlignType.NONE, PanelEffect.NONE, true, 0, 0);
         });
      }

      private static function entryPet(info:SceneInfo, race:int, x:Number, y:Number, name:String, words:String, choices:Array, id:String):void
      {
         scenePet(info, race, x, y, name, function():void { entryTalk(race, name, words, choices); }, id);
      }

      /** A 亚比 standing in a room under its name (id its name in the scene): a click calls open. */
      private static function scenePet(info:SceneInfo, race:int, x:Number, y:Number, name:String, open:Function, id:String):void
      {
         var scene:SceneBase = info.scene as SceneBase;
         if (scene == null || scene.container == null) return;
         try
         {
            var at:Point = standable(scene, x, y);
            var pet:ScenePetAvatar = new ScenePetAvatar(race, at, function(e:MouseEvent):void { open(); }, false);
            pet.name = id;
            pet.x = at.x;
            pet.y = at.y;
            scene.container.addChild(pet);
            TipsManager.getInstance().addTips(pet, name);
         }
         catch (e:Error) { RLog.error("entry " + id + " in " + info.sceneName, e); }
      }

      /** An entry 亚比's talk: its words, a choice for each of its activities, and 我再想想. */
      public static function entryTalk(race:int, name:String, words:String, choices:Array):void
      {
         var npc:Object = npcService();
         if (npc == null || !("showNpcPanelAs" in npc))
         {
            // No talk to be had (the NPC module not loaded): the first activity at once.
            if (choices.length) (choices[0][1] as Function)();
            return;
         }
         entries = [];
         var xml:XML = <config><context/></config>;
         xml.context.@str = words;
         for each (var c:Array in choices)
         {
            var ch:XML = <choice/>;
            ch.@str = String(c[0]);
            ch.@action = "revival_entry:" + entries.length;
            entries.push(c[1]);
            xml.context.appendChild(ch);
         }
         xml.context.appendChild(<choice str="我再想想。"/>);
         listen();
         npc.showNpcPanelAs(xml, name, petPortrait(race));
      }

      /** The 亚比's picture (its large icon) for the talk's left, in a box of a fixed size. */
      private static function petPortrait(race:int):Sprite
      {
         var box:Sprite = new Sprite();
         box.graphics.beginFill(0, 0);
         box.graphics.drawRect(0, 0, 128, 128);
         box.graphics.endFill();
         try
         {
            var icon:DisplayObject = RIcon.container(race, 2, true);
            var fit:Function = function(e:* = null):void
            {
               var b:Rectangle = icon.getBounds(icon);
               if (b.width <= 0 || b.height <= 0) return;
               var k:Number = Math.min(120 / b.width, 120 / b.height);
               icon.scaleX = icon.scaleY = k;
               icon.x = 64 - (b.x + b.width / 2) * k;
               icon.y = 128 - b.bottom * k;
            };
            icon.addEventListener("ON_ICON_LOADED", fit);
            box.addChild(icon);
            fit();
         }
         catch (e:Error) { RLog.error("entry portrait " + race, e); }
         return box;
      }

      /** 踢馆！挑战 and the master's name, in the orange letters of the scenes' signs. */
      private static function masterSign(name:String):Sprite
      {
         var s:Sprite = new Sprite();
         var lines:Array = [["踢馆！挑战", 18, 0], [name, 22, 18]];
         for each (var l:Array in lines)
         {
            var t:TextField = new TextField();
            t.defaultTextFormat = new TextFormat("黑体", int(l[1]), 0xFFD24A, true);
            t.autoSize = "left";
            t.selectable = false;
            t.mouseEnabled = false;
            t.text = String(l[0]);
            t.x = int(l[2]);
            t.y = s.height > 0 ? s.height - 4 : 0;
            t.filters = [new GlowFilter(0x7A1E00, 1, 4, 4, 10), new DropShadowFilter(2, 90, 0x3A0A00, 0.8, 2, 2, 2)];
            s.addChild(t);
         }
         return s;
      }

      /**
       * Advertisements of later years in later copies of rooms, by room: the buttons and stands
       * of their sales and rankings (none answers anything in the 2013 game).
       */
      /** The rooms of the later areas (天界十二宫's 太阳神殿 to 天启之心), whose LATER_PROMOS go as they open. */
      /**
       * The tiles of the activities of 2013–14 in the later areas' rooms whose server is not rebuilt yet:
       * their panels would wait for an answer that never comes, so the tile says so instead.
       */
      private static const ACTIVITY_SOON:Object = {
         // 光翼联盟's other tiles are activities of 2014 (光翼的召唤, 加比家族, 光翼大决战; its 光翼大联盟,
         // 光翼神兽兑换 and 排行榜 are the 联盟's: alliance.ts; 战斗力号: combat.ts).
         alliance: ["btncall", "btnFamily", "btngyfinal"],
         // The rooms of 2013 added from the November 2013 config: their activities (王者之域's 奥拉战记 (its 王者之塔:
         // below; its 潜能试炼场 opens with the room's own code); 蓝宝石神宠秘境's 布阵; 王子密语学院's 兑换 and 神射手; 卡牌达人馆's four).
         spacetimechallenge4: ["btnaolafb"],
         blueaolatree: ["btndeploy"],
         princecollege: ["btnExchange", "btnShooter"],
         kapaidaren: ["btnPublicize", "btnExchange", "btnaolakapai", "btnCleanCard"],
         // 蓝宝乐园's activities of January–March 2014 (its 万王史诗 tile, btnMonth, opens its panel: kingepic.ts)
         // and 王者名人堂's 全国PK赛 ranking (May 2014).
         kingepic1: ["btnSaleEgg", "btnWinterHolidayGiftBag", "btnComicCostume", "btnMagicPrayHouse"],
         spacetimechallenge11: ["btnRank"],
         // 夏洛克自我突破 (June 2014): its 修行 is a game no copy keeps (gameJumpJumpJump).
         deepsea3: ["btnxlk"],
         // The palaces 9–12's 蓝宝石 gifts are 亚比装备 of mid-2013, which this client lacks (zodiac.ts).
         zodiac10: ["btnTrain"], zodiac11: ["btnTrain"], zodiac12: ["btnTrain"], zodiac13: ["btnTrain"]
      };

      private static function soon():void
      {
         NewDialog.showMessage("这个功能还在修复中哦！");
      }

      private static const LATER_AREA_ROOM:RegExp = /^(zodiac0|starshinecity\d|xielunyan\d?|apocalypse\d+|apocalypseheart\d)$/;

      private static const LATER_PROMOS:Object = {
         // 蓝宝石要塞 (later): 万欲之源众望终响, 星辉币兑换商店, 蓝钻兑换, 季赛, 首充蓝宝送.
         bluesquare: ["btnnianfei2026", "btnXHES", "btnLZS", "btnjifeigain26", "btnLBSC"],
         // 六芒前殿 (2025): the 典藏皮肤 sale and the 最强荣耀 stand.
         hexagrampalace1: ["btnmipandiancangpifu", "mchonor"],
         // 奇灵神树 (2020): the 元宵最强荣耀 stand.
         hexagrampalace3: ["mcHonortop"],
         // 六芒内殿 (2025): 光启召唤法阵.
         hexagrampalace4: ["btnGQSC"],
         // 试炼平台 (2014): its 勇者之路 (btnWarrior) opens (wayofwarrior.ts).
         spacetimechallenge2: [],
         // 神宠殿堂 (the copy of 2025): its way to 传奇圣殿 (a later room), its tiles of 2015–16 (大闹天宫,
         // 天神宙斯) and the later ones its code wires to nothing (光启, 星辉, 祈愿, 神宠召唤 …).
         spacetimechallenge5: ["et3", "mcME", "btnGPSZ", "btnGQSC", "btnSupplication", "btnXHZHZ", "btncallofpet"],
         // 炫光森林 (2014): 炫光武器折上折 (activity140213).
         zodiac2: ["btnWeapon"],
         // 万王之殿 (the copy of 2021 of the room of 2014): the 圣王麒麟 tiles of 2021 (王之加冕试炼, 加冕之战, 专属钻装)
         // and its 最强荣耀 stand; the room of 2014 had none of them.
         kingepic0: ["btnSWE", "btnherokirinchallenge", "btnxinghuiqiling", "mchonorqiling"],
         // 龙族圣殿 (2020): the three 帝皇龙 sales and the 最强荣耀 stand.
         msevenstar2: ["btnTQZJL", "btnSLC", "btnSDEDC", "mchonor"],
         // The later areas' rooms in copies of 2016–2026 (their code answers none of these: the tiles
         // of the 异次元, 光启 and later years, the 最强荣耀 stands). Those of their own years stay
         // (星辉之城's 诺, 黑翼社's 试炼 of November 2013, 时空要塞, 云空之国 …).
         zodiac0: ["btnablequipnine", "btnsungodapollo", "btnUST", "btnQYABL", "mchonor", "mchonor1"],
         // 星辉城池 (2025): 光启水晶's 水小诺 and its 快速购买亚比球; 星之崖: 繁星纪念.
         starshinecity0: ["btnreturnwater", "btnBuyBall"],
         starshinecity1: ["btnSXNF"],
         xielunyan3: ["btnGASS13"],
         xielunyan4: ["btnGQTJTHYW", "btnhywgqtz", "mchonor"],
         xielunyan5: ["btnPTBLYS", "btnBWKF26", "btnrollhelloclothes", "mchonor"],
         apocalypse5: ["btnbaihuangfight", "mchonor"],
         apocalypse7: ["btnyuefuben2411"],
         apocalypse12: ["btnxuanhuangfight", "btnrebuildxuanhuangpalace", "btnXH9XB"],
         apocalypseheart0: ["mchonor"],
         apocalypseheart1: ["btnMC25"],
         apocalypseheart2: ["btnheifentianfight", "btnheifantianshop", "btnyishengyishishineskin", "mchonor"],
         apocalypseheart3: ["btnbaifantianfight", "btnbaifengzhuanchang", "btnMF24", "mchonor0", "mchonor1"]
      };

      private static function hide(info:SceneInfo, names:Array):void
      {
         for each (var n:String in names)
         {
            var d:DisplayObject = find(info.scene, n, 3);
            if (d == null) continue;
            d.visible = false;
            if (d is InteractiveObject) InteractiveObject(d).mouseEnabled = false;
            if (d is DisplayObjectContainer) DisplayObjectContainer(d).mouseChildren = false;
         }
      }

      private static function door(info:SceneInfo, name:String, to:String, key:String, tip:String):void
      {
         var scene:SceneBase = info.scene as SceneBase;
         var et:DisplayObject = find(info.scene, name, 3);
         if (scene == null || et == null) return;
         scene.revival::addEntranceFor(et, to, key);
         try { TipsManager.getInstance().addTips(et as InteractiveObject, tip); } catch (e:Error) {}
      }

      /**
       * Arrival points (scene coordinates) that later copies of rooms lost, by room and by
       * the key their neighbours send players with (RECONSTRUCTED: near the door they use).
       */
      private static const ARRIVALS:Object = {
         msevenstar1: {from3to1: [120, 430], from2to1: [740, 390]},
         holysword0: {fromHolySword1: [150, 420], fromHolySword3: [640, 270]},
         yabitrain: {fromyabistudy: [480, 380], fromactualcombat: [890, 300]},
         arenaexterior: {fromAolafight: [800, 380]}
      };

      public static function arrival(sceneName:String, key:String):Point
      {
         var room:Object = ARRIVALS[sceneName];
         var p:Array = room && key ? room[key] as Array : null;
         return p ? new Point(p[0], p[1]) : null;
      }

      /**
       * A door drawn over a later copy's art where its 2013 door was: invisible but for a
       * faint light under the pointer (as the 副本 doors of FbEntrances), walked to and gone through.
       */
      private static function spot(info:SceneInfo, r:Rectangle, to:String, key:String, tip:String):void
      {
         var scene:SceneBase = info.scene as SceneBase;
         if (scene == null) return;
         var face:Sprite = new Sprite();
         face.name = "revivalDoor_" + to;
         var paint:Function = function(alpha:Number):void
         {
            face.graphics.clear();
            face.graphics.beginFill(0xFFFFCC, alpha);
            face.graphics.drawRoundRect(r.x, r.y, r.width, r.height, 40, 40);
            face.graphics.endFill();
         };
         paint(0.001);
         face.addEventListener(MouseEvent.ROLL_OVER, function(e:MouseEvent):void { paint(0.18); });
         face.addEventListener(MouseEvent.ROLL_OUT, function(e:MouseEvent):void { paint(0.001); });
         var area:Sprite = new Sprite();
         area.graphics.beginFill(0, 0);
         area.graphics.drawRect(r.x, r.y, r.width, r.height);
         area.graphics.endFill();
         scene.addChild(area);
         scene.addChild(face);
         scene.revival::addEntranceFor(area, to, key, face);
         try { TipsManager.getInstance().addTips(face, tip); } catch (e:Error) {}
      }

      /**
       * A 亚比 standing in its room (its scene clothes), opening its activity when clicked: for the
       * activities whose places the room's later copy lost (星辉之城's 星诺, M7星云's 侠).
       */
      private static function nuoNpc(info:SceneInfo, race:int, x:Number, y:Number, tip:String, f:Function):void
      {
         var scene:SceneBase = info.scene as SceneBase;
         if (scene == null || scene.container == null) return;
         try
         {
            // It stands still where a player can stand: the point given, or the nearest one off the
            // room's obstruction. Its point given (as the scenes' own 亚比 have it): without one a scene
            // player is put where the player came in.
            var at:Point = standable(scene, x, y);
            var pet:ScenePetAvatar = new ScenePetAvatar(race, at, function(e:MouseEvent):void { f(); }, false);
            pet.name = "revivalNpc" + race;
            pet.x = at.x;
            pet.y = at.y;
            scene.container.addChild(pet);
            TipsManager.getInstance().addTips(pet, tip);
         }
         catch (e:Error) { RLog.error("npc " + race + " in " + info.sceneName, e); }
      }

      /** The point nearest (x, y) where a player can stand in the scene (off its obstruction). */
      private static function standable(scene:SceneBase, x:Number, y:Number):Point
      {
         if (!scene.isBlocked(x, y)) return new Point(x, y);
         for (var r:int = 10; r <= 300; r += 10)
         {
            for (var k:int = 0; k < 24; k++)
            {
               var a:Number = k * Math.PI / 12;
               var px:Number = x + r * Math.cos(a), py:Number = y + r * Math.sin(a);
               if (px > 20 && px < 940 && py > 60 && py < 540 && !scene.isBlocked(px, py)) return new Point(px, py);
            }
         }
         return new Point(x, y);
      }

      /**
       * A 星诺 activity of 星辉之城 as its room opened it: not in a team; its story the first time (the
       * room's own LocalStore key), then its main panel.
       */
      private static function nuoActivity(key:String, storyUrl:String, storyCls:String, url:String, cls:String, storyTakesNext:Boolean):void
      {
         try
         {
            var team:ITeamService = ServiceContainer.getService(ITeamService) as ITeamService;
            if (team != null && team.getMyTeam() != null)
            {
               NewDialog.showFailMessage("组队状态不能参加小星诺的特训或进化小星诺哦！");
               return;
            }
         }
         catch (e:Error) {}
         var main:Function = function():void
         {
            SimpleCustomLoader.loadSingleResource(url, cls, LoadingSpriteType.DIALOG, "正在加载……", function(panel:*):void { panel.showPanel(); });
         };
         var seen:Boolean = true;
         try { seen = key == null || Boolean(LocalStore.getValue(key + SocketClient.instance.myUserName)); } catch (e2:Error) {}
         if (seen)
         {
            main();
            return;
         }
         try { LocalStore.setValue(key + SocketClient.instance.myUserName, true); } catch (e3:Error) {}
         SimpleCustomLoader.loadSingleResource(storyUrl, storyCls, LoadingSpriteType.DIALOG_WITHOUT_CANCLE, "正在加载……", function(story:*):void
         {
            if (storyTakesNext)
            {
               var c:Class = ApplicationDomain.currentDomain.getDefinition(storyCls) as Class;
               new c(main).showPanel();
               return;
            }
            story.showPanel();
            story.addEventListener(MouseEvent.CLICK, function(e:MouseEvent):void
            {
               if (e.target.name == "btnClose") main();
            });
         });
      }

      /** 圣灵星诺 as 星之崖 opened it (StarShineCity1.onClickShlxnchzh): its film the first time, then its panel. */
      private static function showHolyNuo():void
      {
         var key:String = "btnShlxnchzh_firstlog_0308";
         var main:Function = function():void
         {
            SimpleCustomLoader.loadSingleResource("activityres/activity130307/shlxnchzh/shlxnchzh", "mmo.activity130307.shlxnchzh.ShlxnchzhMainPanel",
               LoadingSpriteType.DIALOG_WITHOUT_CANCLE, "正在加载……", function(panel:*):void { panel.showPanel(); });
         };
         var seen:Boolean = true;
         try { seen = Boolean(LocalStore.getValue(key + SocketClient.instance.myUserName)); } catch (e:Error) {}
         if (seen)
         {
            main();
            return;
         }
         try { LocalStore.setValue(key + SocketClient.instance.myUserName, true); } catch (e2:Error) {}
         SimpleCustomLoader.loadSingleResource("activityres/activity130307/shlxnchzh/shlxnchzh_cartoon", "mmo.activity130307.shlxnchzhcartoon.Cartoon",
            LoadingSpriteType.DIALOG_WITHOUT_CANCLE, "正在加载……", function(cartoon:*):void { cartoon.showPanelByData({callback: main, obj: null}); });
      }

      /** 电星诺 as 星辉圣殿 opened it (StarShineCity3.onClickBtnEl): its story the first time, then its panel. */
      private static function showElectricNuo():void
      {
         if (inTeam("组队状态不能参加“摇滚吧！电星诺！”哦！")) return;
         var main:Function = function():void
         {
            SimpleCustomLoader.loadSingleResource("activityres/activity130321/dianxingnuo/electricity_main", "mmo.activity130321.dianxingnuo.ElectricMain",
               LoadingSpriteType.DIALOG, "加载中……", function(panel:*):void { panel.showPanel(); });
         };
         var seen:Boolean = true;
         try { seen = Boolean(LocalStore.getValue("ELECTRIC_OPEN")); } catch (e:Error) {}
         if (seen)
         {
            main();
            return;
         }
         try { LocalStore.setValue("ELECTRIC_OPEN", true); } catch (e2:Error) {}
         SimpleCustomLoader.loadSingleResource("activityres/activity130321/dianxingnuo/electricity_story", "mmo.activity130321.dianxingnuo.ElectricStory",
            LoadingSpriteType.DIALOG, "加载中……", function(story:*):void { story.showPanelByData({fuc: main}); });
      }

      /** 星诺守护 as 日月星殿 opened it (StarShineCity4: its main panel, which plays its own film the first time). */
      private static function showTutelary():void
      {
         SimpleCustomLoader.loadSingleResource("activityres/activity130328/xingnuotutelary/xingnuotutelarymainpanel", "mmo.activity130328.xingnuotutelary.XingNuoTutelaryMainPanel",
            LoadingSpriteType.DIALOG_WITHOUT_CANCLE, "加载中，请稍候......", function(panel:*):void { panel.showPanel(); });
      }

      /**
       * 圣灵星诺's 圣灵力量 (activity130307/shlxnchzh: LeaveConfirmPanel sends the player to 机械废墟 or 发明港口
       * with Shlxnchzh_effectIndex in the room's SceneExtInfo): that room plays its game, the IResourceService
       * shlxnchzh_sceneres (the later scene list that named it is lost).
       */
      private static function holyPower(info:SceneInfo):void
      {
         var ext:SceneExtInfo = info.extInfo as SceneExtInfo;
         if (ext == null || !ext.hadUsed("Shlxnchzh_effectIndex")) return;
         roomRes("activityres/activity130307/shlxnchzh/shlxnchzh_sceneres", "mmo.activity130307.shlxnchzhres.ShlxnchzhResDocClass", "shlxnchzh");
      }

      /** In a team: its words shown (the activities that may not be played in one). */
      private static function inTeam(words:String):Boolean
      {
         try
         {
            var team:ITeamService = ServiceContainer.getService(ITeamService) as ITeamService;
            if (team != null && team.getMyTeam() != null)
            {
               NewDialog.showFailMessage(words);
               return true;
            }
         }
         catch (e:Error) {}
         return false;
      }

      /**
       * 新英雄王大赛 as 新英雄广场 opened it (NewHeroKing0.onClickHeroKing): its story the first time
       * (the room's LocalStore key), then its panel.
       */
      private static function heroKingSignUp():void
      {
         var main:Function = function():void
         {
            SimpleCustomLoader.loadSingleResource("activityres/activity130808/herokingsignup/hks_main", "mmo.activity130808.herokingsignup.HKSMain",
               LoadingSpriteType.DIALOG_WITHOUT_CANCLE, "请稍候..........", function(panel:*):void { panel.showPanelByData(null); });
         };
         var key:String = "newheroking0_act_20130808_HeroKingSignUp2" + SocketClient.instance.myUserName;
         var seen:Boolean = true;
         try { seen = Boolean(LocalStore.getValue(key)); } catch (e:Error) {}
         if (seen)
         {
            main();
            return;
         }
         try { LocalStore.setValue(key, true); } catch (e2:Error) {}
         SimpleCustomLoader.loadSingleResource("activityres/activity130808/herokingsignup/hks_story", "mmo.activity130808.herokingsignup.HKStory",
            LoadingSpriteType.DIALOG_WITHOUT_CANCLE, "请稍候..........", function(story:MovieClip):void
         {
            var done:Boolean = false;
            var end:Function = function():void
            {
               if (done) return;
               done = true;
               story.stop();
               ModalDialogManager.getInstance().removeModalDialog(story);
               main();
            };
            story.addFrameScript(story.totalFrames - 1, end);
            story.addEventListener(MouseEvent.CLICK, function(e:MouseEvent):void
            {
               if (e.target.name == "btnClose") end();
            });
            story.gotoAndPlay(1);
            ModalDialogManager.getInstance().addModalDialogWithChangLayer(story, AlignType.NONE, PanelEffect.NONE, true, 0, 0);
         });
      }

      /**
       * 海盗王的试炼 (activity130530/hdwdsl): its film the first time ("为了成为宇宙海盗王，蒙奇带着麻吉号在宇宙中
       * 历险", Hdwds_Story: it stops on its last frame; its btnClose, 跳过动画), then its panel (Hdwds_MainPl).
       */
      private static function pirateTrial():void
      {
         var main:Function = function():void
         {
            SimpleCustomLoader.loadSingleResource("activityres/activity130530/hdwdsl/hdwdsl_ml", "mmo.activity130530.hdwdsl.Hdwds_MainPl",
               LoadingSpriteType.DIALOG_WITHOUT_CANCLE, "正在加载……", function(panel:*):void { panel.showPanel(); });
         };
         var key:String = "act_20130531_hdwdsl_story" + SocketClient.instance.myUserName;
         var seen:Boolean = true;
         try { seen = Boolean(LocalStore.getValue(key)); } catch (e:Error) {}
         if (seen)
         {
            main();
            return;
         }
         try { LocalStore.setValue(key, true); } catch (e2:Error) {}
         SimpleCustomLoader.loadSingleResource("activityres/activity130530/hdwdsl/hdwdsl_sty", "mmo.activity130530.hdwdsl.Hdwds_Story",
            LoadingSpriteType.DIALOG_WITHOUT_CANCLE, "正在加载……", function(story:MovieClip):void
         {
            var done:Boolean = false;
            story.addEventListener(MouseEvent.CLICK, function(e:MouseEvent):void
            {
               if (done || e.target == null || e.target.name != "btnClose") return;
               done = true;
               story.stop();
               ModalDialogManager.getInstance().removeModalDialog(story);
               main();
            });
            story.gotoAndPlay(1);
            ModalDialogManager.getInstance().addModalDialogWithChangLayer(story, AlignType.NONE, PanelEffect.NONE, true, 0, 0);
         });
      }

      private static function panelSpot(info:SceneInfo, r:Rectangle, tip:String, f:Function, id:String = ""):void
      {
         var face:Sprite = new Sprite();
         face.name = "revivalSpot" + id;
         var paint:Function = function(alpha:Number):void
         {
            face.graphics.clear();
            face.graphics.beginFill(0xFFFFCC, alpha);
            face.graphics.drawRoundRect(r.x, r.y, r.width, r.height, 40, 40);
            face.graphics.endFill();
         };
         paint(0.001);
         face.buttonMode = true;
         face.addEventListener(MouseEvent.ROLL_OVER, function(e:MouseEvent):void { paint(0.18); });
         face.addEventListener(MouseEvent.ROLL_OUT, function(e:MouseEvent):void { paint(0.001); });
         face.addEventListener(MouseEvent.MOUSE_DOWN, function(e:MouseEvent):void { e.stopPropagation(); });
         face.addEventListener(MouseEvent.CLICK, function(e:MouseEvent):void
         {
            e.stopImmediatePropagation();
            f();
         });
         info.scene.addChild(face);
         try { TipsManager.getInstance().addTips(face, tip); } catch (e2:Error) {}
      }

      /** A door a later copy moved above the room: back down so that its top is at y `top`. */
      private static function bringBack(info:SceneInfo, name:String, top:Number):void
      {
         var et:DisplayObject = find(info.scene, name, 3);
         if (et == null || et.parent == null) return;
         var r:Rectangle = et.getBounds(et.parent);
         if (r.bottom > 0) return;
         et.y += top - r.top;
      }

      /** A hotspot that opens something instead of being walked into (a door of the later scene). */
      private static function opener(info:SceneInfo, name:String, tip:String, f:Function):void
      {
         var spot:InteractiveObject = find(info.scene, name, 3) as InteractiveObject;
         if (spot == null) return;
         spot.visible = true;
         if (spot is Sprite) Sprite(spot).buttonMode = true;
         try
         {
            TipsManager.getInstance().removeTips(spot);
            TipsManager.getInstance().addTips(spot, tip);
         }
         catch (e:Error) {}
         spot.addEventListener(MouseEvent.MOUSE_DOWN, function(e:MouseEvent):void { e.stopImmediatePropagation(); }, false, 100);
         spot.addEventListener(MouseEvent.CLICK, function(e:MouseEvent):void
         {
            e.stopImmediatePropagation();
            f();
         }, false, 100);
      }

      /** Answer a button before the scene's own listener does (and instead of it). */
      private static function takeOver(info:SceneInfo, name:String, f:Function):void
      {
         // Every object of the name (蓝宝石要塞's later copy has its buttons twice: the scene's own
         // variable, and the one shown in its overlap).
         var all:Array = [];
         findAll(info.scene, name, 5, all);
         for each (var btn:InteractiveObject in all)
         {
            if (btn is Sprite) Sprite(btn).buttonMode = true;
            btn.addEventListener(MouseEvent.CLICK, function(e:MouseEvent):void
            {
               e.stopImmediatePropagation();
               f();
            }, false, 100);
         }
      }

      private static function findAll(d:DisplayObject, name:String, depth:int, out:Array):void
      {
         if (d == null) return;
         if (d.name == name && d is InteractiveObject) out.push(d);
         var c:DisplayObjectContainer = d as DisplayObjectContainer;
         if (c == null || depth <= 0) return;
         for (var i:int = 0; i < c.numChildren; i++) findAll(c.getChildAt(i), name, depth - 1, out);
      }

      /** Gathering points ([itemId, clip name]) the scene's code could not register. */
      private static function gather(info:SceneInfo, points:Array):void
      {
         var svc:IGatherService = ServiceContainer.getService("GatherService") as IGatherService;
         if (svc == null) return;
         for each (var p:Array in points)
         {
            var mc:MovieClip = find(info.scene, String(p[1]), 3) as MovieClip;
            if (mc != null && !mc.buttonMode) svc.registerGatherMaterial(int(p[0]), mc);
         }
      }

      private static function showGame(id:int):void
      {
         ServiceContainer.instance.tryGetService("GameManager", function(svc:*, o:Object = null):void
         {
            try { if (svc != null) svc.showGame(id); } catch (e:Error) { RLog.error("scene patch game " + id, e); }
         });
      }

      private static function lift(info:SceneInfo):void
      {
         var btn:InteractiveObject = find(info.scene, "btnLadder") as InteractiveObject;
         if (btn == null) return;
         var here:String = String(info.sceneName);
         btn.addEventListener(MouseEvent.MOUSE_DOWN, function(e:MouseEvent):void { e.stopPropagation(); });
         btn.addEventListener(MouseEvent.CLICK, function(e:MouseEvent):void
         {
            e.stopImmediatePropagation();
            if (menu != null) { closeMenu(); return; }
            showMenu(btn.getBounds(LayerManager.stage), here);
         });
      }

      private static function showMenu(r:Rectangle, here:String):void
      {
         menu = new Sprite();
         menu.name = "liftMenu";
         var w:int = 112, rowH:int = 30, h:int = 30 + FLOORS.length * rowH + 6;
         menu.graphics.lineStyle(2, 0x2E86D6);
         menu.graphics.beginFill(0xEAF6FF, 0.96);
         menu.graphics.drawRoundRect(0, 0, w, h, 14, 14);
         menu.graphics.endFill();
         var title:TextField = label("去哪一层？", 13, 0x1F5F99, true);
         title.x = 8;
         title.y = 5;
         menu.addChild(title);
         for (var i:int = 0; i < FLOORS.length; i++)
         {
            var f:Array = FLOORS[i];
            menu.addChild(floorButton(f, f[1] == here, 8, 30 + i * rowH, w - 16));
         }
         menu.x = Math.max(4, Math.min(960 - w - 4, r.x + r.width / 2 - w / 2));
         menu.y = Math.max(4, r.y - h + 30);
         menu.addEventListener(MouseEvent.MOUSE_DOWN, function(e:MouseEvent):void { e.stopPropagation(); });
         LayerManager.getBaseTop().addChild(menu);
      }

      private static function floorButton(f:Array, current:Boolean, x:Number, y:Number, w:Number):Sprite
      {
         var b:Sprite = new Sprite();
         b.name = "lift_" + f[1];
         b.graphics.beginFill(current ? 0xB8C4CF : 0x4FA8EC);
         b.graphics.drawRoundRect(0, 0, w, 26, 10, 10);
         b.graphics.endFill();
         var t:TextField = label(current ? f[0] + "（这里）" : f[0], 13, 0xFFFFFF, true);
         t.autoSize = "none";
         t.width = w;
         t.height = 22;
         t.x = 0;
         t.y = 3;
         var tf:TextFormat = t.getTextFormat();
         tf.align = "center";
         t.setTextFormat(tf);
         b.addChild(t);
         b.x = x;
         b.y = y;
         if (!current)
         {
            b.buttonMode = true;
            b.useHandCursor = true;
            b.mouseChildren = false;
            b.addEventListener(MouseEvent.CLICK, function(e:MouseEvent):void
            {
               e.stopImmediatePropagation();
               closeMenu();
               SceneManager.getInstance().loadScene(f[1], f[2]);
            });
         }
         return b;
      }

      private static function label(s:String, size:int, color:uint, bold:Boolean):TextField
      {
         var t:TextField = new TextField();
         t.defaultTextFormat = new TextFormat("SimSun", size, color, bold);
         t.selectable = false;
         t.mouseEnabled = false;
         t.autoSize = "left";
         t.text = s;
         return t;
      }

      private static function closeMenu():void
      {
         if (menu != null && menu.parent != null) menu.parent.removeChild(menu);
         menu = null;
      }
   }
}
