package mmo.play
{
   import flash.display.Sprite;
   import mmo.play.debug.Tracer;
   import mmo.play.player.PlayerManager;
   import mmo.play.player.PlayerManagerEvent;
   import mmo.play.player.movable.MovableEvent;
   import mmo.play.player.sceneplayer.PlayerBase;
   import mmo.play.player.sceneplayer.ScenePlayer;
   import mmo.play.scene.DocSceneBase;
   import mmo.play.scene.FBSceneBase;
   import mmo.play.scene.FBSceneInfo;
   import mmo.play.scene.FaceDirectionTypes;
   import mmo.play.scene.SceneBase;
   import mmo.play.scene.SceneInfo;
   import mmo.play.scene.SceneManager;
   import mmo.play.scene.SceneManagerEvent;
   import mmo.play.scene.SceneExtInfo;
   import mmo.play.player.dressily.Dressily;
   import mmo.play.player.dressily.DressilyEvent;
   import mmo.play.player.dressily.IDressily;
   import mmo.play.player.movable.IMovable;
   import mmo.play.player.movable.strategy.IMovingStrategy;
   import mmo.play.player.movable.strategy.MouseControlStrategy;
   import mmo.play.player.movable.strategy.RoundPointStrategy;
   import mmo.play.player.movable.strategy.StandBehindStrategy;
   import mmo.play.player.movable.strategy.FollowSlowlyStrategy;
   import mmo.play.flipscene.FlipSceneBase;
   import mmo.play.actthings.helper.ActComHelper;
   import mmo.play.actthings.date.ActDateUtils;
   import mmo.play.action.ActionHelper;
   import mmo.play.activity.helper.Panel_Helper;
   import mmo.play.activity.RefuseInviteHelper;
   import mmo.play.bigscene.event.BigSceneEvent;
   import mmo.play.player.sceneplayer.observer.UserCardObserver;
   import mmo.play.flipscene.helper.flip.FlipHelper;
   import mmo.play.flipscene.helper.player.FlipPlayerGenerator;
   import mmo.play.player.sceneplayer.Player;
   import mmo.play.player.sceneplayer.observer.IPlayerObserver;
   import mmo.play.player.sceneplayer.observer.MyPlayerObserver;
   import mmo.play.scene.DocGameBase;
   import mmo.play.scene.SceneCommandStep;
   import mmo.play.scene.helper.cilckandhit.ClickAndHitEvent;
   import mmo.play.scene.helper.cilckandhit.ClickAndHitHelper;
   import mmo.play.scene.helper.player.DefaultPlayerGenerator;
   import mmo.play.scene.helper.player.IPlayerGenerator;
   import mmo.play.bigscene.BigSceneBase;
   import mmo.play.scene.helper.cache.AutomaticCacheChecker;
   import mmo.play.activity.framework.util.LinkUtil;
   import mmo.play.actthings.data.ActClientSender;
   import mmo.play.scene.helper.draganddrop.DragAndDropHelper;
   import mmo.interfaces.task.ext.TaskNpcPanelConfig;
   import mmo.interfaces.game.GameResultWrapper;
   import mmo.common.datastructure.ConfuseNumber;
   import mmo.loader.SimpleCLParam;
   import mmo.loader.SimpleCLLoader;
   import mmo.common.act_operation.PetFunctionShortcut;
   import mmo.common.movieplayer.KMPlayer;
   import mmo.interfaces.callback.FunCallInfo;
   import mmo.play.activity.helper.SceneLoad_Helper;
   import mmo.play.player.movable.Movable;
   import mmo.play.player.sceneplayer.ScenePetAvatar;
   import mmo.play.task.ITaskInitiallerConfig;
   import mmo.play.task.NewBaseTaskInitialler;
   import mmo.play.task.TaskHelper;
   import mmo.play.task.TaskInitiallerConfig;
   import mmo.common.gqhonour.GQH_Mgr;
   import mmo.common.strongesthonour.SSH_Mgr;
   import mmo.loader.common.datastructures.ResourceObject;
   import mmo.loader.LaterCustomLoader;
   import mmo.loader.scheduler.ResDomain;
   import mmo.play.activity.EasyPanelHelper;
   import mmo.play.task.TaskSubIdsPanelBase;
   import mmo.common.simplemoviehelper.ShowMovieOrCartoonHelper;
   import mmo.common.simplemoviehelper.ShowCartoonHelper;
   import mmo.interfaces.pet.fight.LaterFunctionPermit;
   import mmo.interfaces.notify.LaterNotifyService;
   import mmo.interfaces.task.config.OpenReviewTaskConfig;
   import mmo.common.act_operation.ImperialSecretHelper;
   import mmo.common.utils.tips.LaterTipsMgr;
   import mmo.common.bonus.LaterBonusShow;
   import mmo.interfaces.pet.data.IPetBattleEffDataService;
   import mmo.interfaces.LaterServices;
   import mmo.interfaces.pet.data.LaterPetBattleEff;
   import mmo.interfaces.pet.pm.operation.Ability;
   import mmo.interfaces.pet.pm.operation.IPMOperationData;
   import mmo.interfaces.pet.pm.operation.LaterPMOperationData;
   import mmo.play.activity.helper.NumsZone_Helper;
   import mmo.play.activity.handler.money.MyItemHandler;
   import mmo.util.component.artnumber.LaterArtNumber;
   import mmo.common.rotate.RotateHelper;
   import mmo.interfaces.buff.IBuffCache;
   import mmo.interfaces.buff.LaterBuffCache;
   import mmo.play.petfight.PetFight_HelpPanel;
   import mmo.interfaces.pet.fight.PetFightStateEvent;
   import mmo.interfaces.pet.petdict.IPetDictPanelService;
   import mmo.play.activity.LotteryMovie;
   import mmo.play.activity.helper.CheckCanBuy_Helper;
   import mmo.play.activity.helper.RandomUtil;
   import mmo.play.activity.helper.NickName_Helper;
   import mmo.common.dialog.LaterDialog;
   import mmo.framework.comm.LaterSocket;
   import mmo.common.LaterDisplayUtil;
   import mmo.interfaces.LaterHub;
   import mmo.interfaces.game.LaterGameTable;
   import mmo.interfaces.bossseason.IBossSeason;
   import mmo.interfaces.corps.ICorpsService;
   import mmo.interfaces.corps.ICorpsPanelService;
   import mmo.interfaces.IClosePanel;
   import mmo.common.act_operation.SceneItemClickHandler;
   import com.greensock.TimelineLite;
   import mmo.common.parse.Parse;
   import mmo.common.event.BtEventDispatcher;
   import mmo.common.movieplayer.MovieHelper;
   import mmo.common.movieplayer.FirstMovie;
   import mmo.common.movieplayer.MovieMaster;
   import mmo.interfaces.pet.ui.FilterParam;
   import mmo.play.activity.IActServerData;
   import mmo.play.petfight.PetFightContext;
   import mmo.play.activity.helper.SchedulerBar_Helper;
   import mmo.play.activity.helper.ItemQuantity_Helper;
   import mmo.play.activity.helper.AntiAddition_Helper;
   import mmo.play.activity.helper.SelectPet_Helper;
   import mmo.play.activity.handler.PetFunctionShotCutHandler;
   import mmo.play.display.OverRecurrentMovieClip;
   import mmo.common.UIUtil;
   import mmo.util.cd.SimpleCdManager;
   import mmo.common.simplemoviehelper.PlayMovieHelper;
   import mmo.common.dialog.DialogProxy;
   import com.adobe.utils.LaterStringUtil;
   import mmo.common.shareobject.LaterLocalStore;
   import mmo.common.utils.bit.BitUtil;
   import mmo.play.activity.handler.money.MyXingBiHandler;
   import mmo.play.activity.helper.TimeText_Helper;
   import mmo.loader.scheduler.ResLater;
   import mmo.loader.scheduler.ResParams;
   import mmo.common.material.MaterialResultDialogHelper;
   import mmo.framework.comm.PetClient3;
   import mmo.common.RangeUtil;
   import mmo.play.petfight.SocketListenPetFightContext;

   /**
    * REBUILT. Links the rebuilt scene engine (mmo.play.*) into play.swf, which
    * the loader puts into the main application domain before any <play>
    * module, so the modules that extend its classes (WildPetAvatar is a
    * ScenePlayer) find them whatever their order in config.xml.
    */
   public class DocPlayEngine extends Sprite
   {
      public function DocPlayEngine()
      {
         super();
      }

      private static function compileMe():void
      {
         var b:PlayerManager, c:PlayerManagerEvent, d:MovableEvent, e:PlayerBase, f:ScenePlayer;
         var g:DocSceneBase, h:FBSceneBase, i:FBSceneInfo, j:FaceDirectionTypes, k:SceneBase, l:SceneInfo;
         var m:SceneManager, n:SceneManagerEvent, o:BigSceneBase, p:SceneExtInfo;
         var q1:Dressily, q2:DressilyEvent, q3:IDressily, q4:IMovable, q5:IMovingStrategy, q6:MouseControlStrategy;
         var q7:RoundPointStrategy, q8:StandBehindStrategy, q8b:FollowSlowlyStrategy, q8c:FlipSceneBase, q8d:FlipHelper, q8e:FlipPlayerGenerator, h1:ActComHelper, h2:ActDateUtils, h3:ActionHelper, h4:Panel_Helper, h5:RefuseInviteHelper, h6:BigSceneEvent, h7:UserCardObserver, q9:Player, q10:IPlayerObserver, q11:MyPlayerObserver;
         var q12:DocGameBase, q13:SceneCommandStep, q14:ClickAndHitEvent, q15:ClickAndHitHelper;
         var q16:DefaultPlayerGenerator, q17:IPlayerGenerator;
         var q18:AutomaticCacheChecker, q19:LinkUtil;
         var q20:DragAndDropHelper, q21:TaskNpcPanelConfig, q21b:GameResultWrapper, q21c:ScenePetAvatar;
         var q21d:ConfuseNumber, q21e:SimpleCLParam, q21f:SimpleCLLoader;
         var q22:ITaskInitiallerConfig, q23:NewBaseTaskInitialler, q24:TaskHelper, q25:TaskInitiallerConfig;
         var q26:ActClientSender, q27:Tracer;
         // Main-domain classes of the lost 2013 play.swf that era and later modules name.
         var r1:PetFunctionShortcut, r2:KMPlayer, r3:FunCallInfo, r4:SceneLoad_Helper, r5:Movable;
         // Of the later client, that the later rooms of 天启神界, 黑翼社, 火山小镇 and 天启七星 and the
         // quests of 天启之心 name.
         var r6:GQH_Mgr, r7:SSH_Mgr, r8:ResourceObject, r9:LaterCustomLoader, r10:ResDomain;
         // And 星辉之城's activities of 2013.
         var r11:EasyPanelHelper;
         // The quest series panels 天启神界's quests end on; their films and comics; their 任务回顾 table.
         var r12:TaskSubIdsPanelBase, r13:ShowMovieOrCartoonHelper, r14:OpenReviewTaskConfig;
         // 天界十二宫's panels of late 2013.
         var r15:ImperialSecretHelper, r16:LaterTipsMgr, r17:IPetBattleEffDataService, r18:IClosePanel, r19:MaterialResultDialogHelper;
         // 六龙星系's: 光石之阵's 迷阵 (SceneItemClickHandler) and 疾风之试炼's game (TimelineLite).
         var r20:SceneItemClickHandler, r21:TimelineLite;
         // 黑翼社's (November 2013): 疾星特训's Parse, 天煞挑战's films (ResLater for its ResScheduler.getRes).
         var r22:Parse, r23:ResLater, r24:ResParams;
         // 暗影匣's (April 2014) BtEventDispatcher.
         var r25:BtEventDispatcher;
         // The later helpers of the activities of 2014 (圣域, 深海, 时空要塞).
         var r26:MovieHelper, r27:FirstMovie, r28:MovieMaster, r29:FilterParam, r30:IActServerData, r31:PetFightContext;
         var r32:SchedulerBar_Helper, r33:ItemQuantity_Helper, r34:AntiAddition_Helper, r35:SelectPet_Helper, r36:PetFunctionShotCutHandler;
         var r37:OverRecurrentMovieClip, r38:UIUtil, r39:SimpleCdManager, r40:PlayMovieHelper, r41:DialogProxy;
         var r42:LaterStringUtil, r43:LaterLocalStore, r44:BitUtil, r45:MyXingBiHandler, r46:TimeText_Helper, r47:LaterBonusShow;
         // 天启七星's (July–September 2014): later services, helpers and the 战斗力.
         var r48:LaterServices, r49:LaterPetBattleEff, r50:Ability, r51:IPMOperationData, r52:LaterPMOperationData;
         var r53:NumsZone_Helper, r54:MyItemHandler, r55:LaterArtNumber, r56:RotateHelper;
         // 天启四皇's (August 2014): IBuffCache and its LaterBuffCache, the 挑战秘籍 panels.
         var r57:IBuffCache, r58:LaterBuffCache, r59:PetFight_HelpPanel;
         // 红莲羽朱雀's (September 2014): the later battle-status event and 图鉴 service its panels name.
         var r60:PetFightStateEvent, r61:IPetDictPanelService;
         // 断海流玄武's (September 2014): the 抽取 light and the check before a buy.
         var r62:LotteryMovie, r63:CheckCanBuy_Helper;
         // 龙魂经验迷宫's (August 2014): the 宝箱 placed at random.
         var r64:RandomUtil;
         // 复活神武月's (August 2014): the player's name on its 祈福 wall.
         var r65:NickName_Helper;
         // 骇客小黑数字迷阵's (June 2014): the later NewDialog and SocketClient it asks (all.sh renames).
         var r66:LaterDialog, r67:LaterSocket;
         // 圣域大乱斗's board (May 2014): the later DisplayUtil's clearChildren (all.sh renames).
         var r68:LaterDisplayUtil;
         // 雷霆挑战's and 万钧挑战's (November 2013): the later services their panels ask (all.sh renames).
         var r69:LaterHub, r70:IBossSeason, r71:ICorpsService, r72:ICorpsPanelService;
         // 莫奈向前冲's panel (November 2013): the later GameTable's id of its game (all.sh renames).
         var r73:LaterGameTable;
         // 夜兰的试炼's story (December 2013, 联盟挑战回归).
         var r74:ShowCartoonHelper;
         // 永夜三巨头's IPetRingFunctionPermit (LaterServices).
         var r75:LaterFunctionPermit;
         var r76:LaterNotifyService;
         // 双生进化's (January 2014): the later PetClient3 (checkHavePets).
         var r77:PetClient3;
         // 擎空's 双生机甲's (January 2014) RangeUtil.
         var r78:RangeUtil;
         // 奥天超合体's (June 2014) fights.
         var r79:SocketListenPetFightContext;
      }
   }
}
