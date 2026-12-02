package mmo.petfightnew
{
   import flash.display.DisplayObject;
   import flash.events.EventDispatcher;
   import mmo.common.dialog.NewDialog;
   import mmo.common.eventdispatcher.CommonEventDispatcher;
   import mmo.framework.comm.PetClient;
   import mmo.framework.comm.PetClient2;
   import mmo.framework.comm.SocketClient;
   import mmo.framework.comm.SocketClientEvent;
   import mmo.interfaces.team.ITeamService;
   import mmo.framework.comm.SpacetimeTClient;
   import mmo.framework.comm.SpacetimeClient;
   import mmo.interfaces.InitServiceEvent;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.pet.data.IPetDataService;
   import mmo.interfaces.pet.fight.IPetFight;
   import mmo.interfaces.pet.fight.PetFightEvent;
   import mmo.revival.RLog;

   /**
    * REBUILT pet/loginpetfightnew (mmo.petfightnew.LoginPetFightService,
    * IPetFight): 亚比 battles. The January 2013 module and the battle module it
    * loaded are lost; this speaks the battle part of the 2013 PetClient protocol
    * (PocketMonsterExtension: JOIN_BATTLE_JOINER 2303, START_BATTLE 2401,
    * USE_SKILL 2411, USE_ITEM 2412, SWITCH_PM 2413, ESCAPE 2414, CATCH_PM 2415,
    * STATUS_UPDATE 2421, BATTLE_NEXT_TURN 2402, BATTLE_PM_DYING 2422,
    * FIN_BATTLE 2403, PM_GAIN_EXP 2241, PM_LEVELUP 2242, PM_GAIN_NEW_SKILL
    * 2234) and shows the fight on FightPanel. Like the later service it starts
    * fights through PetClient2 (startPKWithRobot 54_2, fightWithBoss 54_16,
    * startFight 54_22) and tells the game through CommonEventDispatcher
    * (PetFightEvent FIGHT_START, FIGHT_END, ENTER_FIGHT_FAIL).
    */
   public class LoginPetFightService extends EventDispatcher implements IPetFight
   {
      private static const COMMANDS:Array = [2401, 2402, 2403, 2411, 2412, 2413, 2414, 2415, 2417, 2421, 2422, 2241, 2242, 2234];
      private var _canFight:Boolean = true;
      private var panel:FightPanel;

      public function LoginPetFightService()
      {
         super();
      }

      public function init():void
      {
         var sc:SocketClient = SocketClient.instance;
         sc.addEventListener(String(PetClient.RSPN_JOIN_BATTLE_JOINER), onJoinBattle);
         for each (var c:int in COMMANDS) sc.addEventListener(String(c), onBattleCommand);
         dispatchEvent(new InitServiceEvent(InitServiceEvent.onInited, {}));
      }

      private function onJoinBattle(e:SocketClientEvent):void
      {
         if (e.params.msg != undefined)
         {
            if (panel == null) NewDialog.showFailMessage(String(e.params.msg));
            FightPanel.titleView = null;
            CommonEventDispatcher.instance.dispatchEvent(new PetFightEvent(PetFightEvent.ENTER_FIGHT_FAIL));
            return;
         }
         if (panel != null) panel.close();
         RLog.log("fight: joined a battle");
         panel = new FightPanel(this, e.params);
         CommonEventDispatcher.instance.dispatchEvent(new PetFightEvent(PetFightEvent.FIGHT_START, {}));
      }

      private function onBattleCommand(e:SocketClientEvent):void
      {
         if (panel != null) panel.push(int(e.type), e.params);
      }

      /** FightPanel calls this when the battle screen goes away. */
      internal function onPanelClosed(result:Object):void
      {
         panel = null;
         PetClient.instance.viewAllPM();
         PetClient.instance.loadPMMaster();
         CommonEventDispatcher.instance.dispatchEvent(new PetFightEvent(PetFightEvent.FIGHT_END, result));
      }

      // ---------------------------------------------------------------- IPetFight

      public function get canFight():Boolean
      {
         return _canFight;
      }

      public function set canFight(v:Boolean):void
      {
         _canFight = v;
      }

      public function isFighting():Boolean
      {
         return panel != null;
      }

      public function ifSatisfyFightCondition():Boolean
      {
         var data:IPetDataService = ServiceContainer.getService("PetDataService") as IPetDataService;
         return data == null || data.hasAvailablePet();
      }

      public function fightWithPetByRaceId(raceId:int, level:int = -1, canSwitch:Boolean = true, b:Boolean = false, id:int = -1):void
      {
         PetClient2.instance.startPKWithRobot(raceId, level, canSwitch, id);
      }

      public function fightWithTaskPet(raceId:int, level:int = -1, canSwitch:Boolean = true, b:Boolean = false, id:int = -1):void
      {
         PetClient2.instance.startPKWithRobot(raceId, level, canSwitch, id);
      }

      public function fightWithBoss(raceId:String, index:int):void
      {
         PetClient2.instance.fightWithBoss(raceId, index);
      }

      public function fightWithTeamBoss(raceId:String, index:int):void
      {
         PetClient2.instance.fightWithBoss(raceId, index);
      }

      public function startFight(type:int, canCatch:Boolean = false, params:Object = null):void
      {
         params = params || {};
         // FIGHT_WITH_RARE__PET (15): a 亚比 at the level asked (前进吧！木星诺！'s 木星诺, 21481 Lv60), as the
         // 2013 PetFightService.fightWithRarePet: startPKWithRobot, not 54_22.
         if (type == 15)
         {
            FightPanel.titleView = params.commonTitleView as DisplayObject;
            PetClient2.instance.startPKWithRobot(int(params.raceId), int(params.level), true, params.id == undefined ? -1 : int(params.id));
            return;
         }
         // The later panels' commonTitleView (旋风桑吉's rounds to its 秒杀): shown on the battle
         // screen, not sent.
         FightPanel.titleView = params.commonTitleView as DisplayObject;
         if (params.hasOwnProperty("commonTitleView"))
         {
            var sent:Object = {};
            for (var k:String in params) if (k != "commonTitleView") sent[k] = params[k];
            params = sent;
         }
         PetClient2.instance.startFight(type, params);
      }

      public function closeFightPanel():void
      {
         if (panel != null) panel.close();
      }

      /** 亚比对战 with another player (the revival's server, duel.ts): an invitation he answers. */
      public function fightWithOther(name:String):void
      {
         SocketClient.instance.sendXtMessage("PocketMonsterExtension", "revival_duel_invite", {name: name});
      }

      public function matchArena(b:Boolean = false):Boolean
      {
         RLog.stub("LoginPetFightService.matchArena");
         return false;
      }

      /**
       * 炼火道馆's 最强力量PK战 (activity121115/activity_fire/powerfight): its 伤害挑战 against 幻炎, b the
       * 力量祝福 used (the server's: areafuncs.ts, handler 121115Fire_power); the end's hurt is the damage.
       */
      public function hurtFight(b:Boolean = false):void
      {
         startFight(99, false, {handler: "121115Fire_power", wish: b ? 1 : 0});
      }

      public function changeBackgroundRes(file:String, cls:String):void
      {
         FightPanel.backgroundOverride = [cls, file];
      }

      public function resetBackgroundRes():void
      {
         FightPanel.backgroundOverride = null;
      }

      /**
       * 雷霆之塔's floors (activityres/activity121115/thunder/thundertower: {layer, min, sec}). The
       * 2013 battle module that played them is lost: sent as a fight of type 85 (PetExtension 54_22,
       * server gyms.ts; the type is RECONSTRUCTED, between the 踢馆's 84 and 86).
       */
      public function timerFight(o:Object):void
      {
         var p:Object = {};
         for (var k:String in o) p[k] = o[k];
         PetClient2.instance.startFight(85, p);
      }

      public function showGotChallengePanel(name:String, b:Boolean):void
      {
         RLog.stub("LoginPetFightService.showGotChallengePanel");
      }

      /**
       * 魔方迷宫's 黄色 and 橙色 方块 (mazecube/mazecubemain MissionStep): as the 2013 PetFightService, not
       * in a team, then MazeCommonClient.fightInMazeCube(index, raceId), MagicCubicExtension 90_4; the
       * server starts the battle (magiccube.ts). Whether it may be caught is the battle's own (2303 ch).
       */
      public function fightInMagicCubic(index:int, raceId:int, canCatch:Boolean):void
      {
         var team:ITeamService = ServiceContainer.getService(ITeamService) as ITeamService;
         if (team != null && team.getMyTeam() != null)
         {
            NewDialog.showFailMessage("组队状态不能进行魔方迷宫探索！");
            return;
         }
         if (!ifSatisfyFightCondition()) return;
         SocketClient.instance.sendXtMessage("MagicCubicExtension", "90_4", {index: index, raceId: raceId});
      }

      /**
       * 最强防御PK战's 局 (activityres/activity121115/water/waterdefence: insistFight(局, rounds,
       * 防御祝福)): the later client's PetFightService sent startFight(85, {sw: false, lv, buff}); the
       * server knows the rounds of each 局 (gyms.ts).
       */
      public function insistFight(a:int, b:int, c:Boolean = false):void
      {
         PetClient2.instance.startFight(85, {sw: false, lv: a, buff: c});
      }

      public function handleNextFight():void
      {
      }

      public function fightWithDailyTaskPet():void
      {
         RLog.stub("LoginPetFightService.fightWithDailyTaskPet");
      }

      public function disableAutoFight():void
      {
      }

      public function enableAutoFight():void
      {
      }

      public function leaveArena():void
      {
      }

      public function autoFight():void
      {
         RLog.stub("LoginPetFightService.autoFight");
      }

      public function fightInCopy(id:int):void
      {
         PetClient2.instance.fightInCopy(id);
      }

      /** 时空隧道: a group of the floor's 亚比 (SpacetimeClient.startPK, 56_5; in a team the team tunnel's). */
      public function fightWithTowerPet(id:int):void
      {
         var team:ITeamService = ServiceContainer.getService(ITeamService) as ITeamService;
         if (team != null && team.getMyTeam() != null) SpacetimeTClient.instence.startPK(id);
         else SpacetimeClient.instence.startPK(id);
      }

      public function fightInTrainingTower(a:int, b:int = 1, c:Array = null):void
      {
         RLog.stub("LoginPetFightService.fightInTrainingTower");
      }

      /**
       * Nothing of 2013 asks it. 剑圣太白's panel (activity130620/taibai, of 2013–15) asks the later
       * hurtFight(false, start): its call is renamed to this one (rebuild/build/all.sh), and the battle
       * its start asks for is the 伤害挑战 (the server's; the end's hurt is the damage).
       */
      public function switchFightMode(mode:int, o:Object = null):void
      {
         if (o is Function) (o as Function)();
      }
   }
}
