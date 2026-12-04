package mmo.petfightnew
{
   import mmo.common.ModalDialogEvent;
   import mmo.common.ModalDialog;
   import mmo.common.dialog.NewDialog;
   import com.greensock.TweenLite;
   import flash.display.BlendMode;
   import flash.display.DisplayObject;
   import flash.display.DisplayObjectContainer;
   import flash.display.FrameLabel;
   import flash.display.GradientType;
   import flash.display.Graphics;
   import flash.display.MovieClip;
   import flash.display.Shape;
   import flash.display.Sprite;
   import flash.events.Event;
   import flash.events.KeyboardEvent;
   import flash.events.MouseEvent;
   import flash.events.TimerEvent;
   import flash.filters.ColorMatrixFilter;
   import flash.filters.GlowFilter;
   import flash.geom.Matrix;
   import flash.geom.Point;
   import flash.geom.Rectangle;
   import flash.media.Sound;
   import flash.system.ApplicationDomain;
   import flash.text.TextField;
   import flash.text.TextFieldAutoSize;
   import flash.text.TextFormat;
   import flash.text.TextFieldType;
   import flash.text.TextFormatAlign;
   import flash.ui.Keyboard;
   import flash.ui.Mouse;
   import flash.utils.Timer;
   import flash.utils.getDefinitionByName;
   import flash.utils.getTimer;
   import mmo.common.eventdispatcher.CommonEventDispatcher;
   import mmo.framework.comm.PetClient;
   import mmo.framework.comm.SocketClient;
   import mmo.framework.comm.SocketClientEvent;
   import mmo.interfaces.IService;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.material.IMaterialGetPanel;
   import mmo.interfaces.material.item.IItemService;
   import mmo.interfaces.material.item.Item;
   import mmo.interfaces.material.item.UserItem;
   import mmo.interfaces.pet.fight.PetFightEvent;
   import mmo.loader.layer.HangUpLevel;
   import mmo.common.utils.panel.modaldialog.ModalDialogManager;
   import mmo.loader.layer.LayerManager;
   import mmo.loader.scheduler.ResScheduler;
   import mmo.play.scene.SceneInfo;
   import mmo.play.scene.SceneManager;
   import mmo.revival.RDef;
   import mmo.revival.RLog;

   /**
    * REBUILT. The battle screen of a 1v1 亚比 fight, laid out as the official
    * screenshots of December 2011 – November 2012 show it
    * (refs/battle-ui-2011-2012): the wild 亚比 facing us at the upper left,
    * with "Lv16 小花蝶" and a small HP bar under it; mine, seen from behind,
    * near the camera at the lower right; along the right edge my 亚比's HP
    * bar, name plate, LV badge and portrait, the command wheel (道具 捕捉 战斗
    * 亚比 逃跑), the page the wheel opens (four green skills with 威力 and PP
    * and the attribute matchup 强效 / 普通 / 弱效; the balls; the items; the
    * bag), and the 对战 log at the bottom.
    *
    * It runs on the fighting layer of the 2013 LayerManager (the scene and its
    * control bar are hidden meanwhile), over the scene's battle background
    * (petfightbackground/, BackgroundMap). The 亚比 are their battle sprites
    * (FightPetView) at the places of the era pet/fightpreview (myPetHolder
    * 238,242 for the far side, VSPetHolder 626,368 for the near side); skill
    * effects are fightassets/effect<skillId> (mmo.petfight.effect<id>; labels
    * "move" and "all" placed as the preview places them, mirrored for the far
    * side). Server messages queue and play one after another; the commands
    * open when a turn starts (START_BATTLE, BATTLE_NEXT_TURN).
    */
   public class FightPanel extends Sprite
   {
      /** [class, file] set through IPetFight.changeBackgroundRes. */
      public static var backgroundOverride:Array;
      /** An activity's view over the battle (startFight's commonTitleView), for the next battle. */
      public static var titleView:DisplayObject;

      public static const ATTR_NAMES:Array = ["普通", "格斗", "飞行", "毒", "爬行", "土", "虫", "数码", "机械", "火", "水", "木", "电", "神秘", "冰", "上古", "暗黑", "未知", "光明", "龙", "圣灵", "神兵", "王"];
      private static const DEFAULT_BACK:Array = ["mmo.petfight.FightSpace", "petfightbackground/fightspace"];
      private static const BALL_IDS:Object = {32: 1, 64: 1, 67: 1, 68: 1};
      /** 活力豆: the blue movie after them (the later UseItemMovieHelper's 31, 103, 104; and 391). */
      private static const PP_ITEMS:Array = [31, 103, 104, 391];
      /** The places of the era pet/fightpreview: myPetHolder (far) and VSPetHolder (near). */
      private static const FAR:Array = [238, 242];
      private static const NEAR:Array = [626, 368];
      private static const PANEL_X:int = 816;
      /**
       * A turn's time: 30 seconds, as against the game in the later FightConfig (getTurnOperateSeconds,
       * PVE) and as players of 2012 remember it; when it runs out the screen chooses itself: the first
       * skill with uses left (none: it waits, PetClient.standby), or the next 亚比 for a fallen one
       * (the later FightPanel's onAttTimesUp / handleAutoSwitchPM). The same in a 亚比对战.
       */
      private static const TURN_SECONDS:int = 30;
      private static const PANEL_Y:int = 118;

      private var svc:LoginPetFightService;
      private var bgLayer:Sprite = new Sprite();
      private var petLayer:Sprite = new Sprite();
      private var fxLayer:Sprite = new Sprite();
      private var ui:Sprite = new Sprite();
      private var page:Sprite = new Sprite();
      private var popupLayer:Sprite = new Sprite();
      private var floatLayer:Sprite = new Sprite();

      private var me:Object;
      private var vs:Object;
      /**
       * 组队挑战 (the revival server's teambattle.ts): {n, foes, lead}; null in a battle of one against
       * one. Every fighter's view (PlayerBattleInfo) and figure by its place: mine 0, my teammates' 2
       * and 4, the foes 1, 3 and 5 (one against one: 0 and 1).
       */
      private var team:Object;
      private var views:Object = {};
      /** 亚比 felled this battle ("place:race_id") and who is out at each place, for countFalls. */
      private var fell:Object = {};
      private var outAt:Object = {};
      private var pv:Object = {};
      /** The foe my skills go for (its place); in a team battle the one last clicked after a skill. */
      private var tgt:int = 1;
      private var tags:Object = {};
      /**
       * 组队挑战: the skill chosen whose target is still to be clicked (0: none), as the later battle
       * screen asks it (SmallSkillMC.onClick, addClickListener: a skill for one foe or for one teammate,
       * when there are more than one it can be for); a teammate's (pickAlly) or a foe's. The cursor
       * meanwhile is the later ChangeMouse (character 2935 of pet/petfightnew: frame 1 a foe, 2 a
       * teammate), the 亚比 under it glowing (MCPetContainer.applayGlow).
       */
      private var pickId:int = 0;
      private var pickAlly:Boolean;
      private var pickCursor:MovieClip;
      private var pickGlow:FightPetView;
      /** The places of a team battle (the later battle screen's 3v3 put them so: the foes up the left, the team down the right). */
      private static const TEAM_AT:Object = {0: [626, 368], 2: [738, 290], 4: [498, 466], 1: [238, 242], 3: [412, 196], 5: [96, 330]};
      /** The 属性等级 of the 亚比 under the mouse (AttributeLevelPanel), and its slot (-1 none). */
      private var levels:AttributeLevelPanel;
      private var levelSlot:int = -1;
      private var hpShown:Array = [{v: 0}, {v: 0}, {v: 0}, {v: 0}, {v: 0}, {v: 0}];

      // my HUD (top right) and the wild one's label
      private var myBar:Shape = new Shape();
      private var myHpText:TextField;
      private var myName:TextField;
      private var myLv:Sprite;
      private var myPortrait:Sprite = new Sprite();
      private var vsTag:Sprite = new Sprite();
      private var vsBar:Shape = new Shape();
      private var vsName:TextField;
      private var vsIcon:Sprite = new Sprite();
      private var portraitRace:int;
      /** 究极 (battleView.jj): its button; a form change playing (the views' race not followed meanwhile). */
      private var bigBtn:BigSkillButton;
      private var formSwapping:Boolean;
      /** 圣域 out (battleView.sy): its id, background and icon. */
      private var fieldId:String = "";
      private var fieldBack:DisplayObject;
      private var fieldIcon:Sprite;

      private var wheel:Object = {};
      private var current:String = "fight";
      private var log:TextField;
      /** The 聊天 page of the log (the room's chat, as the chat line under it speaks to the room). */
      private var chatLog:TextField;
      private var chatIn:TextField;
      private var tabs:Shape;
      private var tabFight:TextField;
      private var tabChat:TextField;
      private var showingChat:Boolean;
      private var unread:Boolean;
      private var catchTip:Sprite;
      private var tooltip:Sprite;
      /** The tip up is a 异常状态 icon's (it stays when the panel's pages are redrawn). */
      private var statusTipUp:Boolean = false;
      /** Each side's 异常状态 icons, in a row below its name (StatusIcons). */
      private var myStatus:StatusIcons;
      private var vsStatus:StatusIcons;

      private var queue:Array = [];
      private var busy:Boolean = true;
      private var closed:Boolean;
      private var canCatch:Boolean;
      private var canEscape:Boolean;
      private var canSwitch:Boolean;
      private var catchStars:int;
      /** From what part of its HP a ball works (the revival server's chp; a fifth otherwise). */
      private var catchHp:Number = 0.2;
      private var commandsOn:Boolean;
      /** The turn's end (getTimer ms; 0 none): TURN_SECONDS from its start, then the screen acts. */
      private var deadline:int;
      private var clock:Sprite;
      private var clockText:TextField;
      private var clockTimer:Timer;
      private var forcedSwitch:Boolean;
      /** A switch was asked for (a click or the clock) and its answer has not come: no second one. */
      private var switchSent:Boolean;
      /** 自动战斗仪 (server petitems.ts): the battle picks the skills by itself. */
      private var auto:Boolean;
      /** Its button (停止/开启自动战斗), while the player has one with battles left. */
      private var autoBtn:FightButton;
      /** 开启自动战斗 asked, the server's answer awaited. */
      private var autoAsked:Boolean;
      private var turn:int = 1;
      /** The boss's films (BossFilmConfig) and those already played this fight. */
      private var films:Array;
      private var filmsPlayed:Object = {};
      private var film:MovieClip;
      private var results:Array = [];
      private var caught:Object;

      public function FightPanel(svc:LoginPetFightService, join:Object)
      {
         super();
         this.svc = svc;
         canEscape = join.esc != false;
         canSwitch = join.sw != false;
         canCatch = join.ch == true;
         catchStars = Math.max(1, Math.min(5, int(join.cd) || 1));
         if (join.chp != null && Number(join.chp) > 0) catchHp = Number(join.chp);
         team = join.team ? join.team : null;
         takeViews(join.pmmList as Array);
         build();
         // The panels open when the battle starts are put away, as the era fight's enterFight did
         // (ModalDialogManager.clearAll): an activity's panel that asked for the fight stood over the
         // battle screen (黑暗三连星), and shows itself again when the battle ends (FIGHT_END).
         try { ModalDialogManager.getInstance().clearAll(); } catch (e:Error) { RLog.error("fight: panels", e); }
         LayerManager.switchLayer(LayerManager.FIGHTING_LAYER, HangUpLevel.HIDE);
         LayerManager.getFightingScene().addChild(this);
         loadBackground();
         loadSounds();
         var places:Array = placesNow();
         var waiting:int = places.length;
         var ready:Function = function():void
         {
            if (--waiting == 0) onReady();
         };
         for each (var at0:int in places) pv[at0] = makePetViewAt(at0, ready);
         if (team != null)
         {
            // A skill aimed (pickId): a click on a 亚比 it may be for.
            addEventListener(MouseEvent.CLICK, onPick);
            setTarget(tgt);
         }
         // 倒下's movie (the later McPetDie), loaded with the battle.
         if (!RDef.has("mmo.petfightnew.McPetDie")) ResScheduler.getResource("pet/petfightnew_res", function(... a):void {}, "mmo.petfightnew.McPetDie", function(e:* = null):void { RLog.log("fight: no pet/petfightnew_res"); });
         refresh(false);
         showPage("fight");
         setCommands(false);
         // 亚比对战 with another player (the revival's server, duel.ts): his name and his 亚比. Other
         // battles open without a line.
         pvp = join.pvp ? String(join.pvp.vs || "") : null;
         // Names a player wrote (a 亚比's nickname from an imported save): as text, not markup.
         if (pvp != null) addLog("<font color='#7FE0FF'>" + esc(pvp) + "</font>派出了<font color='#FFE66A'>" + esc(petName(vs)) + "</font>！");
      }

      /** The other player's name in a 亚比对战, or null. */
      private var pvp:String;

      // ---------------------------------------------------------------- data

      /**
       * REVIVAL. The later battle screen told the panels each 亚比 felled (PetFightEvent.PET_BE_KILLED:
       * diePetLocalId 6 and up the other side's, killerLocalId 0 mine): 龙皇挑战's second stage counts
       * them (activity140822/dragonkingchallenge, FightUI1). The 2013 PetFightEvent has no such type: the
       * build renames it START_EFFECT there, which nothing else dispatches here. A 亚比 is felled when its
       * view shows no 体力, or (the other side, whose next one comes out by itself) when another stands
       * in its place.
       */
      private function countFalls(list:Array):void
      {
         for each (var o:Object in list || [])
         {
            if (o == null || o.battleView == null) continue;
            var k:int = int(o.battleView.slotId);
            var s:Object = view(o);
            var key:String = String(s.r) + "_" + String(s.i);
            var before:String = outAt[k];
            if (k % 2 == 1 && before != null && before != key && !fell[k + ":" + before]) felled(k, before);
            outAt[k] = key;
            if (int(s.c0) <= 0 && !fell[k + ":" + key]) felled(k, key);
         }
      }

      private function felled(k:int, key:String):void
      {
         fell[k + ":" + key] = true;
         var mine:Boolean = k % 2 == 0;
         CommonEventDispatcher.instance.dispatchEvent(new PetFightEvent(PetFightEvent.START_EFFECT, {diePetLocalId: mine ? 0 : 6, killerLocalId: mine ? 6 : 0}));
      }

      private function takeViews(list:Array):void
      {
         countFalls(list);
         for each (var o:Object in list || [])
         {
            if (o == null || o.battleView == null) continue;
            var k:int = int(o.battleView.slotId);
            views[k] = o;
            if (k == 0) me = o;
            else if (k == 1) vs = o;
         }
         // The foe chosen fell: the next one standing.
         if (team != null && (views[tgt] == null || hpOf(views[tgt]) <= 0))
         {
            for each (var f:int in [1, 3, 5])
            {
               if (views[f] != null && hpOf(views[f]) > 0)
               {
                  setTarget(f);
                  break;
               }
            }
         }
         if (levelSlot >= 0) showLevels(levelSlot);
      }

      /** The places with a 亚比 (0, 1; in a team battle up to 0 to 5). */
      private function placesNow():Array
      {
         var out:Array = [];
         for (var k:int = 0; k < 6; k++) if (views[k] != null || k < 2) out.push(k);
         return out;
      }

      private function get myView():FightPetView
      {
         return pv[0] as FightPetView;
      }

      private function set myView(v:FightPetView):void
      {
         pv[0] = v;
      }

      private function get vsView():FightPetView
      {
         return pv[1] as FightPetView;
      }

      private function set vsView(v:FightPetView):void
      {
         pv[1] = v;
      }

      /** Where a place's 亚比 stands. */
      private function placeAt(slot:int):Array
      {
         if (team != null && TEAM_AT[slot] != null) return TEAM_AT[slot];
         return holder(slot % 2 == 0);
      }

      /** A click while a skill is aimed (组队挑战): on a 亚比 it may be for, the skill goes to it. */
      private function onPick(e:MouseEvent):void
      {
         if (pickId == 0) return;
         var k:int = pickAt(e.stageX, e.stageY);
         if (k < 0) return;
         var id:int = pickId;
         if (!pickAlly) setTarget(k);
         hideTooltip();
         setCommands(false);
         PetClient.instance.useSkill(id, k);
      }

      /** The place under the mouse the skill aimed may be for (a foe standing, or one of my side); -1 none. */
      private function pickAt(sx:Number, sy:Number):int
      {
         for each (var k:int in (pickAlly ? [0, 2, 4] : [1, 3, 5]))
         {
            if (views[k] == null || hpOf(views[k]) <= 0) continue;
            var v:FightPetView = petViewOf(k);
            var tag:DisplayObject = k == 1 ? vsTag : k == 0 ? null : tags[k] as DisplayObject;
            if ((v != null && !v.fallen && v.hitTestPoint(sx, sy, true)) || (tag != null && tag.visible && tag.hitTestPoint(sx, sy, true))) return k;
         }
         return -1;
      }

      /** The places of these with a 亚比 standing. */
      private function standingAt(places:Array):Array
      {
         var out:Array = [];
         for each (var k:int in places) if (views[k] != null && hpOf(views[k]) > 0) out.push(k);
         return out;
      }

      /** A skill aimed: the cursor, the glow, until a 亚比 is clicked (or another command comes). */
      private function startPick(id:int, ally:Boolean):void
      {
         endPick();
         pickId = id;
         pickAlly = ally;
         pickCursor = RDef.make("mmo.petfightnew.TargetCursor") as MovieClip;
         if (pickCursor != null)
         {
            pickCursor.gotoAndStop(ally ? 2 : 1);
            pickCursor.mouseEnabled = pickCursor.mouseChildren = false;
            floatLayer.addChild(pickCursor);
            Mouse.hide();
         }
         if (stage) stage.addEventListener(MouseEvent.MOUSE_MOVE, onPickMove);
         if (stage) onPickMove(new MouseEvent(MouseEvent.MOUSE_MOVE, false, false, stage.mouseX, stage.mouseY));
      }

      private function onPickMove(e:MouseEvent):void
      {
         if (pickId == 0 || closed) return;
         var sx:Number = stage ? stage.mouseX : e.stageX, sy:Number = stage ? stage.mouseY : e.stageY;
         if (pickCursor != null)
         {
            var at:Point = floatLayer.globalToLocal(new Point(sx, sy));
            pickCursor.x = at.x;
            pickCursor.y = at.y;
         }
         var k:int = pickAt(sx, sy);
         var v:FightPetView = k >= 0 ? petViewOf(k) : null;
         if (v == pickGlow) return;
         if (pickGlow != null) pickGlow.filters = null;
         pickGlow = v;
         if (v != null) v.filters = [new GlowFilter(0xFFFF00, 1, 8, 8, 2, 1)];
      }

      /** No skill aimed any more (one went, another command, the battle over). */
      private function endPick():void
      {
         pickId = 0;
         if (pickCursor != null)
         {
            if (pickCursor.parent) pickCursor.parent.removeChild(pickCursor);
            pickCursor = null;
            Mouse.show();
         }
         if (pickGlow != null) pickGlow.filters = null;
         pickGlow = null;
         if (stage) stage.removeEventListener(MouseEvent.MOUSE_MOVE, onPickMove);
      }

      /** The foe my skills go for when none is clicked (the one last clicked; one that fell: the next). */
      private function setTarget(k:int):void
      {
         tgt = k;
      }

      private static function brief(v:Object):Object
      {
         try { return v.battleView.pmList[0]; } catch (e:Error) {}
         return null;
      }

      private static function view(v:Object):Object
      {
         var b:Object = brief(v);
         return b ? b.pmSView : {};
      }

      private static function petName(v:Object):String
      {
         var s:Object = view(v);
         return s.nick ? String(s.nick) : String(s.nm || "亚比");
      }

      private static function hpOf(v:Object):int
      {
         return int(view(v).c0);
      }

      private static function maxHpOf(v:Object):int
      {
         var a:Array = String(view(v).s0 || "1#0").split("#");
         return Math.max(1, int(a[0]) + int(a[1]));
      }

      private function sideView(slot:int):Object
      {
         if (slot == 0) return me;
         if (slot == 1) return vs;
         return views[slot];
      }

      private function petViewOf(slot:int):FightPetView
      {
         return pv[slot] as FightPetView;
      }

      private static function holder(mine:Boolean):Array
      {
         return mine ? NEAR : FAR;
      }

      // ---------------------------------------------------------------- screen

      private function build():void
      {
         addChild(bgLayer);
         addChild(petLayer);
         addChild(fxLayer);
         addChild(ui);
         addChild(popupLayer);
         addChild(floatLayer);
         floatLayer.mouseEnabled = floatLayer.mouseChildren = false;
         addEventListener(MouseEvent.MOUSE_MOVE, onPointer);
         addEventListener(MouseEvent.ROLL_OUT, onPointer);
         levels = new AttributeLevelPanel();
         levels.name = "attributeLevelPanel";
         levels.visible = false;
         popupLayer.addChild(levels);
         if (levels.getChildByName("spAtt0") == null) RLog.log("fight: the 属性等级 panel has no art");
         buildHud();
         buildWheel();
         buildPanel();
         buildLog();
         buildVsTag();
         buildClock();
         buildTitleView();
      }

      /** An activity's view (旋风桑吉's rounds): top middle, under the clock; each turn told (NEXT_TURN). */
      private function buildTitleView():void
      {
         var v:DisplayObject = titleView;
         titleView = null;
         if (v == null) return;
         var r:Rectangle = v.getBounds(v);
         v.x = 480 - r.x - r.width / 2;
         v.y = 56 - r.y;
         if (v is DisplayObjectContainer) DisplayObjectContainer(v).mouseChildren = false;
         ui.addChild(v);
      }

      /** Top middle: the seconds left of the turn (red for the last 5). */
      private function buildClock():void
      {
         clock = new Sprite();
         clock.name = "fightClock";
         clock.mouseEnabled = clock.mouseChildren = false;
         FightSkin.darkPanel(clock.graphics, 0, 0, 64, 40, 14);
         clockText = FightSkin.label("", 24, 0xFFFFFF, 0x15457A, true, TextFormatAlign.CENTER);
         clockText.autoSize = TextFieldAutoSize.NONE;
         clockText.width = 64;
         clockText.height = 34;
         clockText.y = 4;
         clock.addChild(clockText);
         clock.x = 448;
         clock.y = 12;
         clock.visible = false;
         ui.addChild(clock);
         clockTimer = new Timer(250);
         clockTimer.addEventListener(TimerEvent.TIMER, onClock);
         clockTimer.start();
      }

      /** A turn begins (or a fallen 亚比 is to be replaced): its time starts. */
      private function newTurnClock():void
      {
         deadline = auto || forcedSkill() > 0 ? 0 : getTimer() + TURN_SECONDS * 1000;
         onClock(null);
      }

      private function onClock(e:TimerEvent):void
      {
         var waiting:Boolean = deadline > 0 && (commandsOn || (forcedSwitch && !switchSent)) && !closed;
         clock.visible = waiting;
         if (!waiting) return;
         var left:int = Math.max(0, Math.ceil((deadline - getTimer()) / 1000));
         clockText.text = String(left);
         clockText.textColor = left <= 5 ? 0xFF5A3C : 0xFFFFFF;
         if (left <= 0) timesUp();
      }

      /** The turn's time ran out: the next 亚比 for a fallen one, else the first skill with uses left, else wait. */
      private function timesUp():void
      {
         deadline = 0;
         clock.visible = false;
         hideTooltip();
         if (forcedSwitch)
         {
            if (switchSent) return;
            if (current != "pet") showPage("pet");
            for (var i:int = 0; i < page.numChildren; i++)
            {
               var row:PetRow = page.getChildAt(i) as PetRow;
               if (row == null || row.data == null || row.data.pick != true) continue;
               addLog("<font color='#FF9A3C'>时间到了！</font>");
               switchSent = true;
               setCommands(false);
               PetClient.instance.switchPM(int(row.data.i));
               return;
            }
            return;
         }
         if (!commandsOn) return;
         var b:Object = brief(me);
         var id:int = 0;
         for each (var sk:Object in b ? (b.skills as Array) || [] : [])
         {
            if (sk != null && int(String(sk.pp || "0/0").split("/")[0]) > 0) { id = int(sk.id); break; }
         }
         addLog("<font color='#FF9A3C'>时间到了！</font>");
         setCommands(false);
         if (id > 0) PetClient.instance.useSkill(id, tgt, true);
         else PetClient.instance.standby(true);
      }

      /** Top right: HP bar with "cur/max", the name plate, LV badge and the portrait ring. */
      private function buildHud():void
      {
         myBar.x = 548;
         myBar.y = 4;
         ui.addChild(myBar);
         myHpText = FightSkin.label("", 11, 0xFFFFFF, 0x8A3A00, true, TextFormatAlign.CENTER, "Arial");
         myHpText.y = 4;
         ui.addChild(myHpText);
         var plate:Shape = new Shape();
         var g:Graphics = plate.graphics;
         g.lineStyle(1.5, 0x5AA7D6);
         FightSkin.vgrad(g, 98, 17, 0xF4FCFF, 0xBFE4F8, 21);
         g.drawRoundRect(624, 21, 98, 17, 14, 14);
         g.endFill();
         ui.addChild(plate);
         myName = FightSkin.label("", 12, 0x1D4F7A, 0xFFFFFFFF, true, TextFormatAlign.CENTER);
         myName.y = 21;
         ui.addChild(myName);
         myStatus = new StatusIcons(statusTip, hideTooltip);
         myStatus.name = "myStatus";
         // Below the name, in a row of their own.
         myStatus.y = 41;
         ui.addChild(myStatus);
         var ring:Shape = new Shape();
         g = ring.graphics;
         g.lineStyle(2, 0x1E6FA8);
         FightSkin.vgrad(g, 76, 76, 0xC9F0FF, 0x3D9AD2, -7);
         g.drawCircle(779, 31, 38);
         g.endFill();
         g.lineStyle(2, 0xFFFFFF, 0.9);
         FightSkin.vgrad(g, 60, 60, 0xFFF7D8, 0xF2C66A, 1);
         g.drawCircle(779, 31, 30);
         g.endFill();
         ui.addChild(ring);
         myPortrait.x = 779;
         myPortrait.y = 31;
         myPortrait.mouseEnabled = myPortrait.mouseChildren = false;
         ui.addChild(myPortrait);
         // The LV badge sits on the ring's edge, over it.
         myLv = FightSkin.lvBadge(1);
         myLv.x = 731;
         myLv.y = 34;
         ui.addChild(myLv);
      }

      /** The command wheel: 道具 捕捉 战斗 亚比 逃跑 around a glass ring. */
      private function buildWheel():void
      {
         var base:Shape = new Shape();
         var g:Graphics = base.graphics;
         g.lineStyle(2, 0x5AA7D6);
         FightSkin.vgrad(g, 124, 124, 0xEFFAFF, 0x9ED4F1, 0);
         g.drawCircle(891, 61, 58);
         g.endFill();
         g.lineStyle(3, 0x48A6DE);
         g.drawCircle(891, 61, 40);
         g.lineStyle();
         // the little arrows between the bubbles
         g.beginFill(0x48A6DE);
         for each (var a:Array in [[891, 14, 0], [891, 108, 180], [844, 61, 270], [938, 61, 90]])
         {
            var c:Number = Math.cos(a[2] * Math.PI / 180), s:Number = Math.sin(a[2] * Math.PI / 180);
            g.moveTo(a[0] + s * 0 - c * 6, a[1] - c * 0 - s * 6);
            g.lineTo(a[0] + s * 7, a[1] - c * 7);
            g.lineTo(a[0] + c * 6, a[1] + s * 6);
         }
         g.endFill();
         ui.addChild(base);
         var defs:Array = [["item", "道具", 846, 25, 22], ["catch", "捕捉", 936, 25, 22], ["pet", "亚比", 846, 98, 22], ["escape", "逃跑", 936, 98, 22], ["fight", "战斗", 891, 61, 29]];
         for each (var d:Array in defs)
         {
            var b:WheelButton = new WheelButton(d[0], d[1], d[4], d[0] == "fight");
            b.x = d[2];
            b.y = d[3];
            b.addEventListener(MouseEvent.CLICK, onWheel);
            wheel[d[0]] = b;
            ui.addChild(b);
         }
      }

      /** The glass panel under the wheel, joined to it by a short neck. */
      private function buildPanel():void
      {
         var s:Shape = new Shape();
         var g:Graphics = s.graphics;
         FightSkin.frame(g, PANEL_X, PANEL_Y, 142, 316, 18);
         g.lineStyle(2, 0x5AA7D6);
         FightSkin.vgrad(g, 30, 12, 0xEFFAFF, 0xD6EEFA, PANEL_Y - 6);
         g.drawRoundRect(876, PANEL_Y - 6, 30, 14, 8, 8);
         g.endFill();
         g.lineStyle();
         ui.addChildAt(s, 0);
         page.x = 0;
         page.y = 0;
         ui.addChild(page);
      }

      /** Bottom right: the 对战 / 聊天 log and the chat line under it. */
      private function buildLog():void
      {
         var s:Shape = new Shape();
         var g:Graphics = s.graphics;
         FightSkin.darkPanel(g, 688, 438, 270, 96, 14);
         // the chat line
         g.lineStyle(1.5, 0x5AA7D6);
         FightSkin.vgrad(g, 270, 22, 0xD6EFFC, 0x9CD0EE, 536);
         g.drawRoundRect(688, 536, 270, 22, 12, 12);
         g.endFill();
         g.lineStyle(1, 0x7FB8DA);
         g.beginFill(0xFFFFFF);
         g.drawRoundRect(724, 539, 196, 16, 8, 8);
         g.endFill();
         ui.addChild(s);
         // the two tabs down the left side: 对战 (the battle) and 聊天 (the room's chat)
         tabs = new Shape();
         ui.addChild(tabs);
         tabFight = FightSkin.label("对\n战", 11, 0xFFFFFF, 0x15457A, true);
         tabFight.x = 693;
         tabFight.y = 448;
         ui.addChild(tabFight);
         tabChat = FightSkin.label("聊\n天", 11, 0xA9CBEF, 0x0F2C74, true);
         tabChat.x = 693;
         tabChat.y = 492;
         ui.addChild(tabChat);
         tabButton("fightTabLog", 442, 44, false);
         tabButton("fightTabChat", 488, 42, true);
         var cur:TextField = FightSkin.label("当前", 11, 0x1D4F7A, 0xFFFFFFFF, true);
         cur.x = 694;
         cur.y = 540;
         ui.addChild(cur);
         log = new TextField();
         log.defaultTextFormat = new TextFormat("宋体", 12, 0xFFFFFF);
         log.multiline = log.wordWrap = true;
         log.selectable = false;
         log.x = 714;
         log.y = 442;
         log.width = 238;
         log.height = 88;
         ui.addChild(log);
         chatLog = new TextField();
         chatLog.defaultTextFormat = new TextFormat("宋体", 12, 0xFFFFFF);
         chatLog.multiline = chatLog.wordWrap = true;
         chatLog.selectable = false;
         chatLog.x = log.x;
         chatLog.y = log.y;
         chatLog.width = log.width;
         chatLog.height = log.height;
         chatLog.visible = false;
         ui.addChild(chatLog);
         chatIn = new TextField();
         chatIn.type = TextFieldType.INPUT;
         chatIn.defaultTextFormat = new TextFormat("SimSun", 12, 0x333333);
         chatIn.maxChars = 40;
         chatIn.x = 726;
         chatIn.y = 538;
         chatIn.width = 192;
         chatIn.height = 18;
         chatIn.name = "fightChatInput";
         chatIn.addEventListener(KeyboardEvent.KEY_DOWN, function(e:KeyboardEvent):void
         {
            e.stopPropagation();
            if (e.keyCode == Keyboard.ENTER) sendChat();
         });
         chatIn.addEventListener(KeyboardEvent.KEY_UP, function(e:KeyboardEvent):void { e.stopPropagation(); });
         ui.addChild(chatIn);
         var send:Sprite = new Sprite();
         send.name = "fightChatSend";
         send.buttonMode = true;
         send.graphics.lineStyle(1, 0x2A78C6);
         FightSkin.vgrad(send.graphics, 30, 16, 0x6FC4F2, 0x2A78C6, 539);
         send.graphics.drawRoundRect(924, 539, 30, 16, 8, 8);
         send.graphics.endFill();
         var st:TextField = FightSkin.label("发送", 11, 0xFFFFFF, 0x15457A, true);
         st.x = 927;
         st.y = 539;
         st.mouseEnabled = false;
         send.addChild(st);
         send.addEventListener(MouseEvent.CLICK, function(e:MouseEvent):void { e.stopPropagation(); sendChat(); });
         ui.addChild(send);
         drawTabs();
         // What was said in the room just before, then each line heard.
         try
         {
            var talk:Object = ServiceContainer.getService("SceneTalkService");
            for each (var r:Object in (talk ? talk.getTalkMessageRec() : [])) addChat(String(r.userName), String(r.message), false);
         }
         catch (e:Error) {}
         SocketClient.instance.addEventListener(SocketClientEvent.onPublicMessage, onChatHeard);
      }

      private function tabButton(name:String, y:int, h:int, chat:Boolean):void
      {
         var b:Sprite = new Sprite();
         b.name = name;
         b.buttonMode = true;
         b.graphics.beginFill(0xFFFFFF, 0);
         b.graphics.drawRect(690, y, 20, h);
         b.graphics.endFill();
         b.addEventListener(MouseEvent.CLICK, function(e:MouseEvent):void
         {
            e.stopPropagation();
            showChat(chat);
         });
         ui.addChild(b);
      }

      /** The tab shown is the light one; 聊天 glows yellow while it has lines not read. */
      private function drawTabs():void
      {
         var g:Graphics = tabs.graphics;
         g.clear();
         g.lineStyle(1, 0x7FC6F0);
         if (showingChat) FightSkin.vgrad(g, 20, 44, 0x2A5FB0, 0x173E86, 442);
         else FightSkin.vgrad(g, 20, 44, 0x6FC4F2, 0x2A78C6, 442);
         g.drawRoundRectComplex(690, 442, 20, 44, 8, 0, 8, 0);
         g.endFill();
         if (showingChat) FightSkin.vgrad(g, 20, 42, 0x6FC4F2, 0x2A78C6, 488);
         else FightSkin.vgrad(g, 20, 42, 0x2A5FB0, 0x173E86, 488);
         g.drawRoundRectComplex(690, 488, 20, 42, 8, 0, 8, 0);
         g.endFill();
         tabFight.textColor = showingChat ? 0xA9CBEF : 0xFFFFFF;
         tabChat.textColor = showingChat ? 0xFFFFFF : unread ? 0xFFE066 : 0xA9CBEF;
      }

      private function showChat(chat:Boolean):void
      {
         showingChat = chat;
         if (chat) unread = false;
         log.visible = !chat;
         chatLog.visible = chat;
         drawTabs();
      }

      /** A line to the room (SceneTalkService, as the chat line of the scene says it). */
      private function sendChat():void
      {
         var text:String = chatIn.text.replace(/[\r\n]/g, "").replace(/^\s+|\s+$/g, "");
         chatIn.text = "";
         if (text == "") return;
         try
         {
            var talk:Object = ServiceContainer.getService("SceneTalkService");
            if (talk != null) talk.say(text);
            else SocketClient.instance.sendPublicMessage(text);
         }
         catch (e:Error) { RLog.error("fight chat", e); }
         showChat(true);
      }

      private function onChatHeard(e:SocketClientEvent):void
      {
         var u:Object = e.params.sender;
         if (u == null || closed) return;
         addChat(String(u.getName()), String(e.params.message), true);
      }

      private function addChat(name:String, text:String, fresh:Boolean):void
      {
         var esc:Function = function(t:String):String { return t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); };
         chatLog.htmlText = chatLog.htmlText + "<font face='宋体' size='12' color='#FFFFFF'><font color='#7FE0FF'>" + esc(name) + "</font>：" + esc(text) + "</font>";
         chatLog.scrollV = chatLog.maxScrollV;
         if (fresh && !showingChat)
         {
            unread = true;
            drawTabs();
         }
      }

      /** The wild 亚比's label: HP bar, attribute icon and "Lv3小冰犬". */
      private function buildVsTag():void
      {
         vsTag.x = FAR[0];
         vsTag.y = FAR[1] + 12;
         // Only its 异常状态 icons take the mouse (their tips).
         vsTag.mouseEnabled = false;
         vsIcon.mouseEnabled = vsIcon.mouseChildren = false;
         vsBar.x = -42;
         vsTag.addChild(vsBar);
         vsIcon.x = -50;
         vsIcon.y = 20;
         vsTag.addChild(vsIcon);
         vsName = FightSkin.label("", 12, 0xFFFFFF, 0x1A2A40, true, TextFormatAlign.LEFT);
         vsName.x = -40;
         vsName.y = 11;
         vsTag.addChild(vsName);
         vsStatus = new StatusIcons(statusTip, hideTooltip);
         vsStatus.name = "vsStatus";
         vsStatus.y = 30;
         vsTag.addChild(vsStatus);
         ui.addChild(vsTag);
         // A team battle: a label under each other 亚比 (my teammates', the other foes).
         for each (var k:int in [2, 3, 4, 5])
         {
            if (team == null || views[k] == null) continue;
            var tag:SideTag = new SideTag(statusTip, hideTooltip);
            var a:Array = placeAt(k);
            tag.x = a[0];
            tag.y = a[1] + 12;
            tags[k] = tag;
            ui.addChild(tag);
         }
      }

      /** The mouse over a 亚比 (what it draws): its 属性等级 by it, as the later battle screen shows them. */
      private function onPointer(e:MouseEvent):void
      {
         var slot:int = -1;
         if (e.type == MouseEvent.MOUSE_MOVE && !closed)
         {
            for each (var k:int in [1, 3, 5, 0, 2, 4])
            {
               var pk:FightPetView = petViewOf(k);
               if (pk && pk.hitTestPoint(e.stageX, e.stageY, true))
               {
                  slot = k;
                  break;
               }
            }
         }
         if (slot != levelSlot) showLevels(slot);
      }

      private function showLevels(slot:int):void
      {
         levelSlot = slot;
         var v:FightPetView = slot >= 0 ? petViewOf(slot) : null;
         if (v != null && levels.setLevels(String(view(sideView(slot)).bal || "").split("#")))
         {
            // Where the later AttributeLevelController puts it: 10 right of the 亚比, 150 above.
            levels.x = v.x + 10;
            levels.y = v.y - 150;
            popupLayer.addChild(levels);
            levels.visible = true;
            return;
         }
         levels.visible = false;
      }

      private function makePetView(mine:Boolean, ready:Function):FightPetView
      {
         return makePetViewAt(mine ? 0 : 1, ready);
      }

      private function makePetViewAt(slot:int, ready:Function):FightPetView
      {
         var mine:Boolean = slot % 2 == 0;
         var v:FightPetView = new FightPetView(int(view(sideView(slot)).r), !mine);
         var at:Array = placeAt(slot);
         v.x = at[0];
         v.y = at[1];
         // The far 亚比 stands behind the near one (the one lower on the screen in front).
         var depth:int = 0;
         while (depth < petLayer.numChildren && (!(petLayer.getChildAt(depth) is FightPetView) || petLayer.getChildAt(depth).y <= v.y)) depth++;
         petLayer.addChildAt(v, depth);
         // A sprite already in the domain calls back at once, before the caller holds the view: its
         // callback (a refresh looks at the side's view) waits a frame. Called at once, it found the
         // old view still the side's, and made a second one that nothing took away (a switched-out
         // 究极 form left standing under the next 亚比, the same 亚比 twice in its place).
         v.load(function():void { TweenLite.delayedCall(0, ready); });
         return v;
      }

      private function loadBackground():void
      {
         var si:SceneInfo = SceneManager.getInstance().loadedSceneInfo;
         var b:Array = backgroundOverride || BackgroundMap.get(si ? si.sceneName : "") || DEFAULT_BACK;
         var put:Function = function(... a):void
         {
            if (closed || !ApplicationDomain.currentDomain.hasDefinition(b[0])) return;
            var C:Class = getDefinitionByName(b[0]) as Class;
            var d:DisplayObject = new C() as DisplayObject;
            if (d) bgLayer.addChild(d);
         };
         bgLayer.graphics.beginFill(0x0B2F33);
         bgLayer.graphics.drawRect(0, 0, 960, 560);
         bgLayer.graphics.endFill();
         if (ApplicationDomain.currentDomain.hasDefinition(b[0])) put();
         else ResScheduler.getResource(b[1], put, b[0], function(e:* = null):void { RLog.log("fight: no background " + b[1]); });
      }

      // ---------------------------------------------------------------- sounds (pet/petfightmusic: sounds/fightsounds x7001–x7011)

      private var music:Object;

      private function loadSounds():void
      {
         try
         {
            ServiceContainer.instance.tryGetService("PetFightMusicService", function(s:IService, o:Object):void
            {
               music = s;
               try { Object(s).loadPetFightMusicInit(); } catch (e:Error) {}
            });
         }
         catch (e:Error) {}
      }

      private function sound(id:String):void
      {
         try
         {
            var s:Sound = music ? Object(music).getMusicByName({other: id}) as Sound : null;
            if (s) s.play();
         }
         catch (e:Error) {}
      }

      // ---------------------------------------------------------------- HUD

      private function refresh(animate:Boolean):void
      {
         var places:Array = placesNow();
         for each (var k:int in places) followForm(k);
         for each (k in places) refreshSide(k, animate);
         if (current == "fight") showPage("fight");
         showBig();
         showField();
      }

      // ---------------------------------------------------------------- 究极 and 圣域 (the later battle's, 2014)

      /** battleView.jj of my side: {can, left, used, to}, or null for a 亚比 with no 究极. */
      private function jiuji():Object
      {
         try { return me.battleView.jj || null; } catch (e:Error) {}
         return null;
      }

      /** battleView.ao of my side: {id, n, t, p, d, used}, or null for a 亚比 with no 超奥义. */
      private function aoyi():Object
      {
         try { return me.battleView.ao || null; } catch (e:Error) {}
         return null;
      }

      private static const AOYI_NAMES:Array = ["强袭奥义", "潜能奥义", "战界奥义", "神化奥义", "BOSS克星"];

      /** The big-skill button's kind for my 亚比: "jj" (究极), "ao" (超奥义) or "". */
      private function bigKind():String
      {
         return jiuji() != null ? "jj" : (aoyi() != null ? "ao" : "");
      }

      /**
       * The big-skill button over the four skills, as the later skill panel has it (its BigSkillMC
       * above the skill buttons): 究极 (BigSkillMCHandler_ChangeView: 聚能中 while it gathers,
       * 究极变身 when it can, 剩余回合 N while changed) or 超奥义 (BigSkillMCHandler_AoYi: grey once
       * used). The skills move down under it; nothing else moves.
       */
      private function putBig():void
      {
         if (bigKind() == "") return;
         if (bigBtn == null)
         {
            bigBtn = new BigSkillButton();
            bigBtn.name = "bigSkillButton";
            bigBtn.mouseChildren = false;
            bigBtn.scaleX = bigBtn.scaleY = BIG_SCALE;
            bigBtn.addEventListener(MouseEvent.CLICK, onBig);
            bigBtn.addEventListener(MouseEvent.ROLL_OVER, onBigOver);
            bigBtn.addEventListener(MouseEvent.ROLL_OUT, hideTooltip);
            bigBtn.show(2);
            var r:Rectangle = bigBtn.getBounds(bigBtn);
            bigBtn.y = PANEL_Y + 34 - (r.y + r.height / 2) * BIG_SCALE;
         }
         page.addChild(bigBtn);
         showBig();
      }

      private static const BIG_SCALE:Number = 0.8;
      /** The 战斗 wheel's axis, over the skill panel. */
      private static const BIG_AXIS:Number = 890.5;
      /** How far the skills move down under the button, and the attribute row under them. */
      private static const BIG_ROOM:int = 40;
      private static const BIG_ROOM_MATCHUP:int = 34;

      private function bigUsable():Boolean
      {
         var on:Boolean = commandsOn && !forcedSwitch && forcedSkill() <= 0;
         var j:Object = jiuji();
         if (j != null) return on && j.can == true;
         var a:Object = aoyi();
         return on && a != null && a.used != true;
      }

      private function showBig():void
      {
         if (bigBtn == null || bigBtn.parent == null) return;
         var j:Object = jiuji();
         var a:Object = aoyi();
         var grey:Boolean = false;
         if (j != null)
         {
            // A 契约 (BigSkillMCHandler_Bargain): 坐骑召唤 (4), then its 契约技能's name (5) for the battle.
            if (int(j.k) == 2) bigBtn.show(j.on == true ? 5 : 4, 0, String(j.sn || ""));
            else if (int(j.left) > 0) bigBtn.show(3, int(j.left));
            else if (int(j.wait) > 0) bigBtn.show(1);
            // 究极变身 again once a form is over (the later button has no once a battle).
            else bigBtn.show(2);
         }
         else if (a != null)
         {
            bigBtn.show(int(a.t) == 4 ? 8 : 7);
            grey = a.used == true;
         }
         else
         {
            bigBtn.visible = false;
            return;
         }
         bigBtn.visible = true;
         // Its plate centred under the 战斗 wheel (the axis of the wheel and the tab over the
         // skills): the 聚能中/究极变身/剩余回合 plate's middle is at 67.4 in the button, the
         // 超奥义/BOSS克星 one's (with its flag on the left) at 59.3.
         bigBtn.x = BIG_AXIS - (int(bigBtn.mcView ? bigBtn.mcView.currentFrame : 2) >= 7 ? 59.3 : 67.4) * BIG_SCALE;
         bigBtn.filters = grey ? [new ColorMatrixFilter([0.3, 0.59, 0.11, 0, 0, 0.3, 0.59, 0.11, 0, 0, 0.3, 0.59, 0.11, 0, 0, 0, 0, 0, 1, 0])] : [];
         bigBtn.buttonMode = bigBtn.useHandCursor = bigUsable();
      }

      private function onBig(e:MouseEvent):void
      {
         if (jiuji() != null) onJiuji(e);
         else onAoyi(e);
      }

      /** 超奥义's tip (the later BigSkillMCHandler_AoYi's words). */
      private function onBigOver(e:MouseEvent):void
      {
         var j:Object = jiuji();
         // A 契约: what its 坐骑召唤 gives, and its 契约技能 (the later skill icon's tips).
         if (j != null && int(j.k) == 2)
         {
            showTooltip(j.on == true ? String(j.sn) : "坐骑召唤", (j.on == true ? "" : String(j.qd || "") + "\n") + String(j.sn) + "：" + String(j.sd || ""), bigBtn.x - 196, PANEL_Y + 20);
            return;
         }
         var a:Object = aoyi();
         if (a == null || j != null) return;
         var title:String = String(a.n) + "（" + (AOYI_NAMES[int(a.t)] || "") + "）";
         var body:String = int(a.t) == 4 ? String(a.d) : "威力：" + (int(a.p) < 0 ? "-" : String(int(a.p))) + (a.used == true ? "\t已使用\n" : "\t未使用\n") + String(a.d) + "\n每场战斗超奥义仅可使用一次";
         showTooltip(title, body, bigBtn.x - 196, PANEL_Y + 20);
      }

      /** 超奥义: its skill, as a skill of the four (once a battle). */
      private function onAoyi(e:MouseEvent):void
      {
         e.stopPropagation();
         var a:Object = aoyi();
         if (closed || a == null || !bigUsable()) return;
         hideTooltip();
         setCommands(false);
         PetClient.instance.useSkill(int(a.id), tgt);
      }

      /**
       * The 超奥义's movie before its blow (the later AoYiMovieHelper: pet/aoyitakeeffectmovie/
       * aoyitakeeffectmoviebase, its mc holding aoyitakeeffectmovie<race>, over the whole screen).
       */
      private function playAoyiMovie(race:int, then:Function):void
      {
         var done:Boolean = false;
         var base:MovieClip;
         var guard:Timer = new Timer(15000, 1);
         var end:Function = function(... a):void
         {
            if (done) return;
            done = true;
            guard.stop();
            if (base)
            {
               base.stop();
               if (base.parent) base.parent.removeChild(base);
            }
            then();
         };
         guard.addEventListener(TimerEvent.TIMER_COMPLETE, end);
         guard.start();
         var id:int = race % 10000;
         var baseCls:String = "mmo.petfightnew.TakeEffectMovieBase";
         var raceCls:String = "mmo.petfightnew.TakeEffectMovie" + id;
         var play:Function = function(... a):void
         {
            if (done || closed) { end(); return; }
            if (!ApplicationDomain.currentDomain.hasDefinition(baseCls) || !ApplicationDomain.currentDomain.hasDefinition(raceCls)) { end(); return; }
            base = new (getDefinitionByName(baseCls) as Class)() as MovieClip;
            var pic:DisplayObject = new (getDefinitionByName(raceCls) as Class)() as DisplayObject;
            var holder:DisplayObjectContainer = base ? base.getChildByName("mc") as DisplayObjectContainer : null;
            if (base == null || pic == null || holder == null || base.totalFrames < 2) { end(); return; }
            holder.addChild(pic);
            base.x = base.y = 0;
            popupLayer.addChild(base);
            base.addFrameScript(base.totalFrames - 1, end);
            base.gotoAndPlay(1);
         };
         var getRace:Function = function(... a):void
         {
            if (ApplicationDomain.currentDomain.hasDefinition(raceCls)) play();
            else ResScheduler.getResource("pet/aoyitakeeffectmovie/aoyitakeeffectmovie" + id, play, raceCls, function(e:* = null):void { end(); });
         };
         if (ApplicationDomain.currentDomain.hasDefinition(baseCls)) getRace();
         else ResScheduler.getResource("pet/aoyitakeeffectmovie/aoyitakeeffectmoviebase", getRace, baseCls, function(e:* = null):void { end(); });
      }

      private function onJiuji(e:MouseEvent):void
      {
         e.stopPropagation();
         var j:Object = jiuji();
         if (closed || !commandsOn || j == null || j.can != true || forcedSwitch) return;
         hideTooltip();
         setCommands(false);
         SocketClient.instance.sendXtMessage("PocketMonsterExtension", "1407", {reqPSId: 0, turn: turn});
      }

      /**
       * 2417: a 亚比 changes into its 究极 form, as the later ChangePetView: the form loaded first,
       * its cut-in over the screen (showTalkMovie), then ChangeViewEffectUp over the 亚比 and
       * ChangeViewEffectDown under it together, the background dimmed (DisplayUtil.setBrightHalf);
       * at Up's 14th frame the 亚比 goes and the form grows in its place (12 frames), at its 16th the
       * points it gets rise over it (AbilityMovie). A 契约 (零夜战骑, 辉月战骑: 坐骑召唤) has no
       * cut-in: petfightres/bargainres' MCBargain over it, the screen shaking at its 10th frame as
       * the form comes (showBargainMovie). Then the round goes on. Mine (reqSId 0), or in a 亚比对战
       * the other player's (reqSId 1): the same films at the far 亚比, its cut-in the far side's.
       */
      private function changeForm(p:Object):void
      {
         var slot:int = int(p.reqSId);
         var mine:Boolean = slot % 2 == 0;
         addLines(p.desc);
         if (p.refused)
         {
            if (slot == 0) setCommands(true);
            later(0);
            return;
         }
         takeViews(p.pmmList as Array);
         formSwapping = true;
         var at:Array = placeAt(slot);
         var old:FightPetView = petViewOf(slot);
         var ups:Array = (p.up as Array) || [];
         var qiyue:Boolean = p.qiyue == true;
         var nv:FightPetView;
         var swapped:Boolean = false;
         var finished:Boolean = false;
         var swap:Function = function(frames:int):void
         {
            if (swapped) return;
            swapped = true;
            if (old) old.dispose();
            nv.visible = true;
            nv.scaleX = nv.scaleY = 0;
            TweenLite.to(nv, frames, {scaleX: 1, scaleY: 1, useFrames: true});
            sound("x7005");
         };
         var done:Function = function():void
         {
            if (finished) return;
            finished = true;
            swap(1);
            bgLayer.filters = [];
            formSwapping = false;
            refresh(true);
            later(0.3);
         };
         // As long as its movies at most (the cut-in's own guard is 10 s), whatever becomes of them.
         TweenLite.delayedCall(20, function():void { if (!closed) done(); });
         var make:Function = function(cls:String):MovieClip
         {
            if (closed || !ApplicationDomain.currentDomain.hasDefinition(cls)) return null;
            var mc:MovieClip = new (getDefinitionByName(cls) as Class)() as MovieClip;
            if (mc == null || mc.totalFrames < 2) return null;
            mc.x = at[0];
            mc.y = at[1];
            mc.mouseEnabled = mc.mouseChildren = false;
            return mc;
         };
         var effects:Function = function(... a):void
         {
            var up:MovieClip = make("mmo.petfightnew.common.ChangeViewEffectUp");
            var down:MovieClip = make("mmo.petfightnew.common.ChangeViewEffectDown");
            if (up == null) { done(); return; }
            if (down) petLayer.addChildAt(down, old && old.parent == petLayer ? petLayer.getChildIndex(old) : 0);
            petLayer.addChild(up);
            dim();
            up.addFrameScript(13, function():void { swap(12); });
            up.addFrameScript(15, function():void { abilityMovie(ups, slot); });
            up.addFrameScript(up.totalFrames - 1, function():void
            {
               up.stop();
               if (up.parent) up.parent.removeChild(up);
               if (down)
               {
                  down.stop();
                  if (down.parent) down.parent.removeChild(down);
               }
               done();
            });
            if (down) down.gotoAndPlay(1);
            up.gotoAndPlay(1);
         };
         var bargain:Function = function(... a):void
         {
            var mc:MovieClip = make("mmo.petfightnew.common.MCBargain");
            if (mc == null) { done(); return; }
            petLayer.addChild(mc);
            dim();
            mc.addFrameScript(9, function():void
            {
               shake();
               swap(12);
            });
            mc.addFrameScript(mc.totalFrames - 1, function():void
            {
               mc.stop();
               if (mc.parent) mc.parent.removeChild(mc);
               done();
            });
            mc.gotoAndPlay(1);
         };
         var load:Function = function(file:String, cls:String, then:Function):void
         {
            if (ApplicationDomain.currentDomain.hasDefinition(cls)) then();
            else ResScheduler.getResource(file, then, cls, function(e:* = null):void { done(); });
         };
         nv = makePetViewAt(slot, function():void
         {
            if (closed || finished) return;
            if (qiyue) load("petfightres/bargainres", "mmo.petfightnew.common.MCBargain", bargain);
            else playChangeMovie(int(p.raceId) || int(view(sideView(slot)).r), function():void
            {
               load("petfightres/changeviewres", "mmo.petfightnew.common.ChangeViewEffectUp", effects);
            }, !mine);
         });
         nv.visible = false;
         pv[slot] = nv;
      }

      /** The background dimmed under a form's change (the later DisplayUtil.setBrightHalf). */
      private function dim():void
      {
         bgLayer.filters = [new ColorMatrixFilter([1, 0, 0, 0, -100, 0, 1, 0, 0, -100, 0, 0, 1, 0, -100, 0, 0, 0, 1, 0])];
      }

      /**
       * The skills whose 亚比's move shakes the screen at its "shake" frame, not on a crit (the later
       * ShakeSkillConfig: 君焰狼王's 弦月之斩, 嗨皮兔's 嗨皮水雷).
       */
      private static const SHAKE_SKILLS:Array = [21043, 11311];

      private var shaking:Boolean;

      /** The screen shaking (the later FightPanel.shake / ScreenShaker): 10 frames, up to 10 across and 5 up or down. */
      private function shake():void
      {
         if (shaking || closed) return;
         shaking = true;
         var n:int = 0;
         var x0:Number = x, y0:Number = y;
         var jolt:Function = function(e:Event = null):void
         {
            if (closed || ++n >= 10)
            {
               removeEventListener(Event.ENTER_FRAME, jolt);
               x = x0;
               y = y0;
               shaking = false;
               return;
            }
            x = x0 + Math.random() * 20 - 10;
            y = y0 + Math.random() * 10 - 5;
         };
         addEventListener(Event.ENTER_FRAME, jolt);
      }

      /**
       * The points a 究极 form gets rising over it (the later showAbilityMovie): AbilityMovie at the
       * form, its mc<k> for the k-th of the points it gets, at the frame of that number (in the later
       * order 攻击, 特攻, 防御, 特防, 体力, 速度); gone when the first has played.
       */
      private function abilityMovie(ups:Array, slot:int = 0):void
      {
         if (closed || ups == null) return;
         // The 2417's up: 体力, 攻击, 防御, 特攻, 特防, 速度.
         var effect:Array = [int(ups[1]), int(ups[3]), int(ups[2]), int(ups[4]), int(ups[0]), int(ups[5])];
         var mv:AbilityMovie = new AbilityMovie();
         var at:Array = placeAt(slot);
         mv.x = at[0];
         mv.y = at[1];
         mv.mouseEnabled = mv.mouseChildren = false;
         var gone:Function = function():void { mv.stop(); if (mv.parent) mv.parent.removeChild(mv); };
         var count:int = 0;
         for (var i:int = 0; i < effect.length; i++)
         {
            var mc:MovieClip = mv.getChildByName("mc" + i) as MovieClip;
            if (mc != null)
            {
               mc.visible = false;
               mc.gotoAndStop(1);
               if (mc.getChildByName("mc") is MovieClip) MovieClip(mc.getChildByName("mc")).gotoAndStop(1);
            }
            if (effect[i] == 0) continue;
            mc = mv.getChildByName("mc" + count) as MovieClip;
            if (mc == null) continue;
            mc.visible = true;
            mc.gotoAndStop(i + 1);
            var inner:MovieClip = mc.getChildByName("mc") as MovieClip;
            if (inner)
            {
               if (count == 0) inner.addFrameScript(inner.totalFrames - 1, function():void { gone(); });
               inner.gotoAndPlay(1);
            }
            count++;
         }
         if (count == 0) return;
         petLayer.addChild(mv);
         TweenLite.delayedCall(4, gone);
      }

      /**
       * A form over (its rounds out): the later ChangeViewStatus — the 亚比 loaded, ChangeViewEndMovie
       * over the form, at its 12th frame the form gone and the 亚比 growing in its place (25 frames).
       */
      private function formBack(slot:int, then:Function):void
      {
         formSwapping = true;
         var old:FightPetView = petViewOf(slot);
         var finished:Boolean = false;
         var nv:FightPetView;
         var swapped:Boolean = false;
         var swap:Function = function():void
         {
            if (swapped) return;
            swapped = true;
            if (old) old.dispose();
            nv.visible = true;
            nv.scaleX = nv.scaleY = 0;
            TweenLite.to(nv, 25, {scaleX: 1, scaleY: 1, useFrames: true});
         };
         var done:Function = function():void
         {
            if (finished) return;
            finished = true;
            swap();
            formSwapping = false;
            then();
         };
         TweenLite.delayedCall(6, function():void { if (!closed) done(); });
         nv = makePetViewAt(slot, function():void
         {
            if (closed || finished) return;
            var mc:ChangeViewEndMovie = new ChangeViewEndMovie();
            if (mc.totalFrames < 12) { done(); return; }
            mc.x = old ? old.x : placeAt(slot)[0];
            mc.y = old ? old.y : placeAt(slot)[1];
            mc.mouseEnabled = mc.mouseChildren = false;
            petLayer.addChild(mc);
            mc.addFrameScript(11, swap);
            mc.addFrameScript(mc.totalFrames - 1, function():void
            {
               mc.stop();
               if (mc.parent) mc.parent.removeChild(mc);
               done();
            });
            mc.gotoAndPlay(1);
         });
         nv.visible = false;
         pv[slot] = nv;
      }

      /** A side whose 亚比 is standing in another form than its view shows (a 究极 form over): its slot, or -1. */
      private function formOver():int
      {
         if (formSwapping) return -1;
         for each (var slot:int in placesNow())
         {
            var v:FightPetView = petViewOf(slot);
            var r:int = int(view(sideView(slot)).r);
            if (v != null && r > 0 && r != v.race && hpOf(sideView(slot)) > 0) return slot;
         }
         return -1;
      }

      /**
       * The 究极 form's cut-in before it changes (the later ChangePetView.showTalkMovie): its
       * picture and name sweeping over the screen, pet/petfightchangeviewmovie/movie<form>_0
       * (_1 for the far side: isFace, the other player's 亚比 in a 亚比对战), the movie at 0,0 over
       * the battle. A form without one goes straight on, as there.
       */
      private function playChangeMovie(race:int, then:Function, far:Boolean = false):void
      {
         var key:String = (race % 10000) + (far ? "_1" : "_0");
         var cls:String = "mmo.petfightnew.common.fightcontroller.ChangeViewMovie" + key;
         var done:Boolean = false;
         var mc:MovieClip;
         var guard:Timer = new Timer(10000, 1);
         var end:Function = function(... a):void
         {
            if (done) return;
            done = true;
            guard.stop();
            if (mc)
            {
               mc.stop();
               if (mc.parent) mc.parent.removeChild(mc);
            }
            then();
         };
         guard.addEventListener(TimerEvent.TIMER_COMPLETE, end);
         guard.start();
         var play:Function = function(... a):void
         {
            if (done || closed || !ApplicationDomain.currentDomain.hasDefinition(cls)) { end(); return; }
            mc = new (getDefinitionByName(cls) as Class)() as MovieClip;
            if (mc == null || mc.totalFrames < 2) { end(); return; }
            mc.x = mc.y = 0;
            popupLayer.addChild(mc);
            mc.addFrameScript(mc.totalFrames - 1, end);
            mc.gotoAndPlay(1);
         };
         if (race <= 0) end();
         else if (ApplicationDomain.currentDomain.hasDefinition(cls)) play();
         // Asked for without the class name: ResScheduler never calls back when a named class is missing.
         else ResScheduler.getResource("pet/petfightchangeviewmovie/movie" + key, play, "", function(e:* = null):void { end(); });
      }

      /** A side's 亚比 shown in another form than its view (究极 over): the view follows. */
      private function followForm(slot:int):void
      {
         var v:FightPetView = petViewOf(slot);
         if (formSwapping || v == null || int(view(sideView(slot)).r) == v.race || int(view(sideView(slot)).r) <= 0) return;
         // A fallen 究极 form stays fallen (its 亚比 is not shown standing again).
         if (hpOf(sideView(slot)) <= 0) return;
         var nv:FightPetView = makePetViewAt(slot, function():void { v.dispose(); });
         pv[slot] = nv;
         nv.alpha = 0;
         TweenLite.to(nv, 0.4, {alpha: 1});
      }

      /** battleView.sy of either side: {id, n, d}, or null. */
      private function fieldOut():Object
      {
         for each (var v:Object in [me, vs])
         {
            try { if (v.battleView.sy) return v.battleView.sy; } catch (e:Error) {}
         }
         return null;
      }

      /** The background out: a skill's (battleView.bg of either side: 夜之域, 星神之域, a 战界奥义), else the 圣域's. */
      private function backOut():String
      {
         for each (var v:Object in [me, vs])
         {
            try { if (v.battleView.bg) return String(v.battleView.bg); } catch (e:Error) {}
         }
         var f:Object = fieldOut();
         return f ? "306_" + String(f.id) : "";
      }

      /**
       * 圣域: its icon at the top with its name and words (petfightbsicon/icon_306_<id>), as the
       * later BackGroundViewHandler showed it; the background is showBack's.
       */
      private function showField():void
      {
         showBack();
         var f:Object = fieldOut();
         var id:String = f ? String(f.id) : "";
         if (id == fieldId) return;
         fieldId = id;
         if (fieldIcon && fieldIcon.parent) fieldIcon.parent.removeChild(fieldIcon);
         fieldIcon = null;
         if (id == "") return;
         var key:String = "306_" + id;
         var title:String = String(f.n) + "圣域";
         var words:String = String(f.d || "");
         fieldIcon = new Sprite();
         fieldIcon.name = "fieldIcon";
         fieldIcon.x = 480;
         fieldIcon.y = 78;
         fieldIcon.addEventListener(MouseEvent.ROLL_OVER, function(e:MouseEvent):void { showTooltip(title, words, 380, 110); });
         fieldIcon.addEventListener(MouseEvent.ROLL_OUT, hideTooltip);
         ui.addChild(fieldIcon);
         var icon:Sprite = fieldIcon;
         var cls:String = "mmo.petfightnew.BSIcon_" + key;
         ResScheduler.getResource("petfightbsicon/icon_" + key, function(... a):void
         {
            if (closed || !ApplicationDomain.currentDomain.hasDefinition(cls)) return;
            var C:Class = getDefinitionByName(cls) as Class;
            var d:DisplayObject = new C() as DisplayObject;
            if (d == null) return;
            d.x = -0.5 * d.width;
            d.y = -0.6 * d.height;
            icon.addChild(d);
         }, cls, function(e:* = null):void {});
      }

      /** The key of the background shown ("" the room's). */
      private var backKey:String = "";

      /**
       * A skill's or a 圣域's background over the room's, as the later BackGroundViewHandler
       * changed it: skillbackground/skillbackground_<key>, its BackGroundAppearMovie<key> played
       * once, then BackGroundMovie<key> stays; when it goes, BackGroundDisappearMovie<key> plays.
       */
      private function showBack():void
      {
         var key:String = backOut();
         if (key == backKey) return;
         var old:String = backKey;
         backKey = key;
         if (fieldBack && fieldBack.parent) fieldBack.parent.removeChild(fieldBack);
         fieldBack = null;
         var dis:String = "BackGroundDisappearMovie" + old;
         if (old != "" && ApplicationDomain.currentDomain.hasDefinition(dis))
         {
            var D:Class = getDefinitionByName(dis) as Class;
            var gone:MovieClip = new D() as MovieClip;
            if (gone && gone.totalFrames > 1)
            {
               bgLayer.addChild(gone);
               gone.addFrameScript(gone.totalFrames - 1, function():void
               {
                  gone.stop();
                  if (gone.parent) gone.parent.removeChild(gone);
               });
               gone.gotoAndPlay(1);
            }
         }
         if (key == "") return;
         var put:Function = function(... a):void
         {
            if (closed || backKey != key) return;
            var appear:String = "BackGroundAppearMovie" + key, still:String = "BackGroundMovie" + key;
            var show:Function = function():void
            {
               if (closed || backKey != key || !ApplicationDomain.currentDomain.hasDefinition(still)) return;
               var S:Class = getDefinitionByName(still) as Class;
               fieldBack = new S() as DisplayObject;
               if (fieldBack) bgLayer.addChild(fieldBack);
            };
            if (!ApplicationDomain.currentDomain.hasDefinition(appear)) { show(); return; }
            var A:Class = getDefinitionByName(appear) as Class;
            var mc:MovieClip = new A() as MovieClip;
            if (mc == null || mc.totalFrames < 2) { show(); return; }
            bgLayer.addChild(mc);
            mc.addFrameScript(mc.totalFrames - 1, function():void
            {
               mc.stop();
               if (mc.parent) mc.parent.removeChild(mc);
               show();
            });
            mc.gotoAndPlay(1);
         };
         ResScheduler.getResource("skillbackground/skillbackground_" + key, put, "BackGroundMovie" + key, function(e:* = null):void { RLog.log("fight: no background " + key); });
      }

      private function refreshSide(slot:int, animate:Boolean):void
      {
         var v:Object = sideView(slot);
         var s:Object = view(v);
         var hp:int = hpOf(v), max:int = maxHpOf(v);
         // The 异常状态 with an icon go below the name as icons (pmSView.sts); the rest
         // (风暴 and the other states, 护盾N) stay words in brackets after it.
         var words:Array = [];
         for each (var w:String in (s.st ? String(s.st).split(",") : [])) if (!StatusIcons.hasIcon(w)) words.push(w);
         var st:String = words.length ? " [" + words.join("][") + "]" : "";
         var icons:StatusIcons = slot == 0 ? myStatus : vsStatus;
         if (slot < 2) icons.show(s.sts is Array ? s.sts as Array : null);
         var iconW:Number = icons.count ? icons.count * (StatusIcons.W + 2) - 2 : 0;
         if (slot >= 2)
         {
            // A team battle's other 亚比: its label.
            var tag:SideTag = tags[slot] as SideTag;
            if (tag != null) tag.show("Lv" + int(s.lv) + petName(v) + st, attrOf(v), s.sts is Array ? s.sts as Array : null);
         }
         else if (slot == 0)
         {
            myName.text = petName(v) + st;
            myName.x = 673 - myName.width / 2;
            myStatus.x = Math.round(673 - iconW / 2);
            TextField(myLv.getChildByName("lv")).text = String(int(s.lv));
            TextField(myLv.getChildByName("lv")).x = -TextField(myLv.getChildByName("lv")).width / 2;
            myHpText.text = hp + "/" + max;
            myHpText.x = 645 - myHpText.width / 2;
            if (portraitRace != int(s.r))
            {
               portraitRace = int(s.r);
               FightSkin.petIcon(myPortrait, portraitRace, 52);
            }
         }
         else
         {
            vsName.text = "Lv" + int(s.lv) + petName(v) + st;
            vsStatus.x = vsName.x + 2;
            FightSkin.attributeIcon(vsIcon, attrOf(v), 16);
         }
         if (team != null && hp > 0 && labelOf(slot) != null) labelOf(slot).visible = true;
         var shown:Object = hpShown[slot];
         TweenLite.killTweensOf(shown);
         if (animate && shown.v != hp)
         {
            TweenLite.to(shown, 0.6, {v: hp, onUpdate: function():void { drawBar(slot, shown.v, max); }});
         }
         else
         {
            shown.v = hp;
            drawBar(slot, hp, max);
         }
      }

      private function drawBar(slot:int, hp:Number, max:int):void
      {
         if (slot == 0) FightSkin.hpBar(myBar.graphics, 195, 15, hp / max, true);
         else if (slot == 1) FightSkin.hpBar(vsBar.graphics, 84, 9, hp / max, false);
         else if (tags[slot] != null) SideTag(tags[slot]).drawBar(hp / max);
      }

      /** The 亚比's first attribute (pmSView.t, which the revival server adds to PetBriefInfo's fields). */
      private static function attrOf(v:Object):int
      {
         var s:Object = view(v);
         return s.t != undefined ? int(s.t) : 0;
      }

      private function addLog(html:String):void
      {
         if (html == null || html == "") return;
         log.htmlText = log.htmlText + "<font face='宋体' size='12' color='#FFFFFF'>" + html + "</font>";
         log.scrollV = log.maxScrollV;
      }

      /** A server line: "吉拉使用了背摔！" reads "[吉拉] 使用了 背摔" in green and blue, as in 2011. */
      private function addServerLine(line:String):void
      {
         if (line == null || line == "") return;
         var m:Array = line.match(/^(.+?)使用了(.+?)！$/);
         if (m) addLog("<font color='#7CFF6A'>[" + esc(m[1]) + "]</font> 使用了 <font color='#66E0FF'>" + esc(m[2]) + "</font>");
         else addLog(esc(line));
      }

      private function addLines(desc:*, from:int = 0):void
      {
         var a:Array = String(desc || "").split("\n");
         for (var i:int = from; i < a.length; i++) addServerLine(a[i]);
      }

      private static function esc(s:String):String
      {
         return s.split("&").join("&amp;").split("<").join("&lt;").split(">").join("&gt;");
      }

      /** Damage and healing numbers over a 亚比: "-23", "克制-112", "暴击-40", "+40", "MISS". */
      private function float(slot:int, value:String, color:uint, big:Boolean = false, dx:Number = 0, dy:Number = 0):void
      {
         var t:TextField = new TextField();
         t.defaultTextFormat = new TextFormat("Arial Black", big ? 34 : 28, color, true);
         t.autoSize = TextFieldAutoSize.LEFT;
         t.selectable = false;
         t.text = value;
         t.filters = [new GlowFilter(0xFFFFFF, 1, 3, 3, 10), new GlowFilter(0x5A0A00, 1, 2, 2, 6)];
         var at:Array = placeAt(slot);
         t.x = at[0] - t.width / 2 - (slot % 2 == 0 ? 0 : 20) + dx;
         t.y = at[1] - 150 + dy;
         floatLayer.addChild(t);
         TweenLite.to(t, 1.3, {y: t.y - 40, alpha: 0, delay: 0.3, onComplete: function():void { if (t.parent) t.parent.removeChild(t); }});
      }

      /**
       * A 连击 as the battle screen of 2013–14 showed it: each hit's number, small and red, put
       * under the last in columns over the 亚比 (a hit every 8 frames, more than 8 hits within 50
       * frames, as the later SkillResultHandler times them; a 暴击 hit's number yellow), then the
       * whole damage, big and yellow, "连击-4294"; the numbers stay until it goes. The digits are
       * the later battle module's (HitDigits, TotalDigits); without them, text.
       */
      private function playHits(slot:int, list:Array, cri:Array, eff:Number, total:int, done:Function):void
      {
         var n:int = list.length;
         var gap:Number = n > 8 ? 50 / 24 / n : 8 / 24;
         var at:Array = placeAt(slot);
         const ROWS:int = 6, ROW_H:int = 19, COL_W:int = 54;
         var cols:int = Math.ceil(n / ROWS);
         // On the screen, however many hits (极限飓风拳's up to 59: ten columns), left of the panel.
         var left:Number = Math.max(36, Math.min(800 - cols * COL_W, at[0] - (slot % 2 == 0 ? 0 : 20) - cols * COL_W / 2));
         var top:Number = at[1] - 165;
         var shown:Array = [];
         var hit:Function = function(i:int):void
         {
            TweenLite.delayedCall(gap * i, function():void
            {
               if (closed) return;
               var d:int = int(list[i]);
               var c:Boolean = cri != null && int(cri[i]) == 1;
               var num:DisplayObject = d > 0 ? hitNumber(d, c) : missText();
               num.x = left + int(i / ROWS) * COL_W;
               num.y = top + (i % ROWS) * ROW_H;
               floatLayer.addChild(num);
               shown.push(num);
               // A little jump as it comes.
               num.scaleX *= 1.25;
               num.scaleY *= 1.25;
               TweenLite.to(num, 0.12, {scaleX: num.scaleX / 1.25, scaleY: num.scaleY / 1.25});
            });
         };
         for (var i:int = 0; i < n; i++) hit(i);
         TweenLite.delayedCall(gap * n + 0.2, function():void
         {
            if (closed) return;
            if (total < 0)
            {
               var sum:Sprite = totalNumber(-total);
               var w:Number = Number(sum.name) > 0 ? Number(sum.name) : sum.width;
               sum.x = Math.max(6, Math.min(800 - w, at[0] - (slot % 2 == 0 ? 0 : 20) - w / 2));
               sum.y = top + Math.min(n, ROWS) * ROW_H - 6;
               floatLayer.addChild(sum);
               shown.push(sum);
               sum.alpha = 0;
               TweenLite.to(sum, 0.15, {alpha: 1});
            }
            // overwrite 0: beside the tweens these already have (a TweenLite on the same thing
            // would stop them).
            for each (var o:DisplayObject in shown)
            {
               TweenLite.to(o, 0.5, {alpha: 0, delay: 1.3, overwrite: 0, onComplete: function(x:DisplayObject):void { if (x.parent) x.parent.removeChild(x); }, onCompleteParams: [o]});
            }
            done();
         });
      }

      /** n into the digit clips n0…n7 of a HitDigits / TotalDigits (frame 1 + the digit, from `from`); false: no art. */
      private static function digits(mc:MovieClip, n:int, from:int = 1):Boolean
      {
         if (mc == null || !(mc.getChildByName("n0") is MovieClip)) return false;
         var ds:Array = String(Math.max(0, n)).split("");
         for (var k:int = 0; k < 8; k++)
         {
            var c:MovieClip = mc.getChildByName("n" + k) as MovieClip;
            if (c == null) continue;
            c.visible = k < ds.length;
            if (c.visible) c.gotoAndStop(from + int(ds[k]));
         }
         return true;
      }

      /** One hit's "-202" of a 连击, its top left where it is put, about 18 high (a 暴击's yellow). */
      private function hitNumber(d:int, crit:Boolean):DisplayObject
      {
         var mc:MovieClip = crit ? new TotalDigits() : new HitDigits();
         mc.mouseEnabled = mc.mouseChildren = false;
         if (digits(mc, d))
         {
            var holderSp:Sprite = new Sprite();
            var b:Rectangle = shownBounds(mc);
            var k:Number = 18 / Math.max(1, b.height);
            mc.scaleX = mc.scaleY = k;
            mc.x = -b.left * k;
            mc.y = -b.top * k;
            holderSp.addChild(mc);
            holderSp.mouseEnabled = holderSp.mouseChildren = false;
            return holderSp;
         }
         var t:TextField = new TextField();
         t.defaultTextFormat = new TextFormat("Arial Black", 15, crit ? 0xFFC22E : 0xF0342A, true);
         t.autoSize = TextFieldAutoSize.LEFT;
         t.selectable = false;
         t.text = "-" + d;
         t.filters = [new GlowFilter(0x5A0A00, 1, 2, 2, 6)];
         return t;
      }

      private function missText():DisplayObject
      {
         var t:TextField = new TextField();
         t.defaultTextFormat = new TextFormat("Arial Black", 14, 0xFFFFFF, true);
         t.autoSize = TextFieldAutoSize.LEFT;
         t.selectable = false;
         t.text = "MISS";
         t.filters = [new GlowFilter(0x173F7A, 1, 2, 2, 6)];
         return t;
      }

      /** "连击-4294": the words, then the yellow digits (with their "-"), about 44 high. */
      private function totalNumber(sum:int):Sprite
      {
         var s:Sprite = new Sprite();
         s.mouseEnabled = s.mouseChildren = false;
         var words:TextField = new TextField();
         words.autoSize = TextFieldAutoSize.LEFT;
         words.selectable = false;
         words.defaultTextFormat = new TextFormat("Arial Black", 38, 0xFFC830, true);
         var mc:MovieClip = new TotalDigits();
         var art:Boolean = digits(mc, sum);
         words.text = art ? "连击" : "连击-" + sum;
         words.filters = [new GlowFilter(0xFFF2B0, 1, 2, 2, 3, 1, true), new GlowFilter(0x7A1600, 1, 4, 4, 12)];
         s.addChild(words);
         if (art)
         {
            var b:Rectangle = shownBounds(mc);
            var k:Number = 44 / Math.max(1, b.height);
            mc.scaleX = mc.scaleY = k;
            mc.x = words.width - 4 - b.left * k;
            mc.y = words.height / 2 - (b.top + b.height / 2) * k;
            s.addChild(mc);
            // Its width without the digit clips left hidden (a container counts them).
            s.name = String(mc.x + b.right * k);
         }
         return s;
      }

      /** The bounds of what a clip shows (its hidden children left out), in its own space. */
      private static function shownBounds(mc:MovieClip):Rectangle
      {
         var r:Rectangle = null;
         for (var i:int = 0; i < mc.numChildren; i++)
         {
            var c:DisplayObject = mc.getChildAt(i);
            if (!c.visible) continue;
            var cb:Rectangle = c.getBounds(mc);
            r = r == null ? cb : r.union(cb);
         }
         return r != null ? r : mc.getBounds(mc);
      }

      /** The skill's name called out by the 亚比 that uses it ("龙牙剑!!"). */
      private function callout(slot:int, text:String):void
      {
         var t:TextField = FightSkin.label(text + "!!", 16, 0xFFFFFF, 0x173F7A, true);
         var at:Array = placeAt(slot);
         t.x = slot % 2 == 0 ? at[0] - 140 : at[0] + 30;
         t.y = at[1] - (slot % 2 == 0 ? 190 : 170);
         floatLayer.addChild(t);
         TweenLite.to(t, 0.4, {alpha: 0, delay: 1.1, onComplete: function():void { if (t.parent) t.parent.removeChild(t); }});
      }

      // ---------------------------------------------------------------- the wheel and its pages

      private function setCommands(on:Boolean):void
      {
         if (!on) endPick();
         commandsOn = on;
         if (on) switchSent = false;
         applyCommandState();
         if (on && !forcedSwitch && forcedSkill() > 0) TweenLite.delayedCall(1.2, useForced);
         else if (on && auto && !forcedSwitch) TweenLite.delayedCall(1.2, autoSkill);
      }

      /** The skill my 亚比 uses this turn by itself (蓄力, 连续攻击N回合: battleView.forced), or 0. */
      private function forcedSkill():int
      {
         try { return int(me.battleView.forced); } catch (e:Error) {}
         return 0;
      }

      /** It goes on with that skill: nothing is chosen this turn. */
      private function useForced():void
      {
         var id:int = forcedSkill();
         if (closed || !commandsOn || forcedSwitch || id <= 0) return;
         hideTooltip();
         setCommands(false);
         PetClient.instance.useSkill(id, tgt, true);
      }

      /**
       * 自动战斗仪: the battle chooses the skill (skill -1: the server's autoChoice, the hardest
       * blow against this foe among those with uses left), as if clicked.
       */
      private function autoSkill():void
      {
         if (closed || !commandsOn || !auto || forcedSwitch) return;
         hideTooltip();
         setCommands(false);
         PetClient.instance.useSkill(-1, tgt, true);
      }

      /** Top left: 停止自动战斗 (the player chooses from now on) or 开启自动战斗 (server revival_auto). */
      private function showAutoButton():void
      {
         if (autoBtn == null)
         {
            autoBtn = new FightButton("停止自动战斗", 112, 30, 13, null, -1, true);
            autoBtn.x = 12;
            autoBtn.y = 12;
            autoBtn.name = "autoFight";
            autoBtn.addEventListener(MouseEvent.CLICK, onAutoButton);
            ui.addChild(autoBtn);
            SocketClient.instance.addEventListener("revival_auto", onAutoReply);
         }
         autoBtn.text = auto ? "停止自动战斗" : "开启自动战斗";
      }

      private function onAutoButton(e:MouseEvent):void
      {
         e.stopPropagation();
         if (closed) return;
         var stop:Boolean = auto;
         if (stop)
         {
            auto = false;
            TweenLite.killDelayedCallsTo(autoSkill);
            addLog("<font color='#7FE0FF'>自动战斗仪停止了，请选择技能。</font>");
            showAutoButton();
            if (commandsOn) newTurnClock();
         }
         autoAsked = !stop;
         SocketClient.instance.sendXtMessage("PetExtension", "revival_auto", {on: stop ? 0 : 1});
      }

      private function onAutoReply(e:SocketClientEvent):void
      {
         var asked:Boolean = autoAsked;
         autoAsked = false;
         if (closed || e.params == null || auto) return;
         if (e.params.auto != true)
         {
            // No battle left on the device (or this battle is not one it fights).
            if (asked) addLog("<font color='#7FE0FF'>" + (int(e.params.left) > 0 ? "这场战斗不能自动战斗哦。" : "自动战斗仪已经用完了。") + "</font>");
            return;
         }
         auto = true;
         addLog("<font color='#7FE0FF'>自动战斗仪开启中（还可以使用" + int(e.params.left) + "次）</font>");
         showAutoButton();
         deadline = 0;
         onClock(null);
         if (commandsOn && !forcedSwitch && forcedSkill() <= 0) TweenLite.delayedCall(0.5, autoSkill);
      }

      private function applyCommandState():void
      {
         var on:Boolean = commandsOn && !forcedSwitch && forcedSkill() <= 0;
         WheelButton(wheel.fight).enabled = on || current != "fight";
         WheelButton(wheel.item).enabled = on;
         WheelButton(wheel.catch).enabled = on && canCatch;
         WheelButton(wheel.pet).enabled = (on && canSwitch) || forcedSwitch;
         WheelButton(wheel.escape).enabled = on && canEscape;
         showBig();
         for (var i:int = 0; i < page.numChildren; i++)
         {
            var c:DisplayObject = page.getChildAt(i);
            if (c is SkillRow) SkillRow(c).enabled = on && SkillRow(c).pp > 0;
            else if (c is SlotButton) SlotButton(c).enabled = on;
            else if (c is PetRow) PetRow(c).enabled = (on || (forcedSwitch && !switchSent)) && PetRow(c).data.pick == true;
         }
      }

      private function onWheel(e:MouseEvent):void
      {
         var n:String = DisplayObject(e.currentTarget).name;
         if (n == "escape")
         {
            if (!commandsOn) return;
            setCommands(false);
            PetClient.instance.escape();
            return;
         }
         showPage(n);
      }

      private function showPage(n:String):void
      {
         if (n != "fight") endPick();
         current = n;
         for each (var key:String in ["fight", "item", "catch", "pet"]) WheelButton(wheel[key]).selected = key == n;
         while (page.numChildren) page.removeChildAt(0);
         if (!statusTipUp) hideTooltip();
         if (catchTip && catchTip.parent) catchTip.parent.removeChild(catchTip);
         if (n == "fight") fightPage();
         else if (n == "catch") itemPage(true);
         else if (n == "item") itemPage(false);
         else if (n == "pet") petPage();
         applyCommandState();
      }

      /** 战斗: the four skills and, under them, how my attribute fares against theirs. */
      private function fightPage():void
      {
         var b:Object = brief(me);
         var skills:Array = b ? (b.skills as Array) || [] : [];
         var room:Boolean = bigKind() != "";
         for (var i:int = 0; i < 4; i++)
         {
            var row:SkillRow = new SkillRow(skills[i]);
            row.name = "fightSkill" + i;
            row.x = PANEL_X + 5;
            row.y = PANEL_Y + 20 + i * 50 + (room ? BIG_ROOM : 0);
            if (skills[i])
            {
               row.addEventListener(MouseEvent.CLICK, onSkill);
               row.addEventListener(MouseEvent.ROLL_OVER, onSkillOver);
               row.addEventListener(MouseEvent.ROLL_OUT, hideTooltip);
            }
            page.addChild(row);
         }
         putBig();
         var mult:Number = matchup();
         var y:int = PANEL_Y + 238 + (room ? BIG_ROOM_MATCHUP : 0);
         var mineIcon:Sprite = new Sprite();
         mineIcon.x = PANEL_X + 116;
         mineIcon.y = y + 12;
         page.addChild(mineIcon);
         FightSkin.attributeIcon(mineIcon, attrOf(me), 24);
         var theirIcon:Sprite = new Sprite();
         theirIcon.x = PANEL_X + 26;
         theirIcon.y = y + 12;
         page.addChild(theirIcon);
         FightSkin.attributeIcon(theirIcon, attrOf(vs), 24);
         var pill:Shape = new Shape();
         var g:Graphics = pill.graphics;
         g.lineStyle(1.5, 0xB24A00);
         FightSkin.vgrad(g, 46, 20, 0xFFD27A, 0xF07A12, y + 2);
         g.drawRoundRect(PANEL_X + 48, y + 2, 46, 20, 18, 18);
         g.endFill();
         g.lineStyle(2, 0xF07A12);
         g.moveTo(PANEL_X + 40, y + 12);
         g.lineTo(PANEL_X + 48, y + 12);
         g.moveTo(PANEL_X + 94, y + 12);
         g.lineTo(PANEL_X + 102, y + 12);
         g.beginFill(0xF07A12);
         g.lineStyle();
         g.moveTo(PANEL_X + 38, y + 12);
         g.lineTo(PANEL_X + 44, y + 7);
         g.lineTo(PANEL_X + 44, y + 17);
         g.endFill();
         page.addChild(pill);
         var t:TextField = FightSkin.label(mult > 1 ? "强效" : (mult < 1 ? (mult == 0 ? "无效" : "弱效") : "普通"), 12, 0xFFFFFF, 0x9A3A00, true, TextFormatAlign.CENTER);
         t.x = PANEL_X + 71 - t.width / 2;
         t.y = y + 3;
         page.addChild(t);
         var tip:TextField = FightSkin.label("我方属性对敌方", 10, 0x2A6F9A, 0xFFFFFFFF, false, TextFormatAlign.CENTER, "宋体");
         tip.x = PANEL_X + 71 - tip.width / 2;
         tip.y = y + 28;
         page.addChild(tip);
      }

      /** How my 亚比's own attribute does against the wild one's (battleView.mu, from the attribute table of pmdata). */
      private function matchup():Number
      {
         return me && me.battleView && me.battleView.mu != undefined ? Number(me.battleView.mu) : 1;
      }

      private function onSkillOver(e:MouseEvent):void
      {
         var row:SkillRow = e.currentTarget as SkillRow;
         var s:Object = row.data;
         var kinds:Array = ["物理攻击", "特殊攻击", "属性攻击"];
         showTooltip(String(s.name) + "（" + (ATTR_NAMES[int(s.t)] || "") + "·" + (kinds[int(s.k)] || "") + "）", String(s.d || ""), row.x - 196, row.y);
      }

      private function showTooltip(title:String, body:String, x:Number, y:Number):void
      {
         hideTooltip();
         tooltip = new Sprite();
         tooltip.name = "fightTip";
         tooltip.mouseEnabled = tooltip.mouseChildren = false;
         var t1:TextField = FightSkin.label(title, 12, 0xFFFFFF, 0xFFFFFFFF, true, TextFormatAlign.LEFT, "宋体");
         t1.x = 8;
         t1.y = 5;
         var t2:TextField = new TextField();
         t2.defaultTextFormat = new TextFormat("宋体", 12, 0xFFE66A);
         t2.multiline = t2.wordWrap = true;
         t2.width = 172;
         t2.autoSize = TextFieldAutoSize.LEFT;
         t2.selectable = false;
         t2.text = body;
         t2.x = 8;
         t2.y = 24;
         var g:Graphics = tooltip.graphics;
         g.lineStyle(1, 0x6FB6E8);
         g.beginFill(0x123A7A, 0.92);
         g.drawRoundRect(0, 0, 190, t2.y + t2.height + 8, 8, 8);
         g.endFill();
         tooltip.addChild(t1);
         tooltip.addChild(t2);
         tooltip.x = x;
         tooltip.y = y;
         popupLayer.addChild(tooltip);
      }

      /** A 异常状态's tip by its icon: its name, its words, 剩余持续回合数. */
      private function statusTip(title:String, words:String, icon:DisplayObject):void
      {
         var p:Point = popupLayer.globalToLocal(icon.localToGlobal(new Point(0, StatusIcons.H + 4)));
         showTooltip(title, words, Math.max(4, Math.min(p.x, 960 - 194)), p.y);
         statusTipUp = true;
      }

      private function hideTooltip(e:MouseEvent = null):void
      {
         if (tooltip && tooltip.parent) tooltip.parent.removeChild(tooltip);
         tooltip = null;
         statusTipUp = false;
      }

      /** 捕捉 (balls) and 道具 (体力糖, 活力豆): the items of IItemService in squares with their counts. */
      private function itemPage(balls:Boolean):void
      {
         var list:Array = [];
         var items:IItemService;
         try
         {
            items = ServiceContainer.getService("ItemService") as IItemService;
            for each (var u:UserItem in items.getMyItemsByType(balls ? 6 : 5))
            {
               if (u.quantity <= 0 || balls != (BALL_IDS[u.materialId] == 1)) continue;
               list.push(u);
            }
         }
         catch (err:Error)
         {
            RLog.error("fight items", err);
         }
         for (var i:int = 0; i < 6; i++)
         {
            var u2:UserItem = list[i] as UserItem;
            var slot:SlotButton = new SlotButton(u2 ? u2.materialId : 0, u2 ? u2.quantity : 0, u2 ? {id: u2.materialId, ball: balls, item: u2.material} : null);
            slot.name = "fightSlot" + i;
            slot.x = PANEL_X + 10 + (i % 2) * 66;
            slot.y = PANEL_Y + 22 + int(i / 2) * 64;
            if (u2)
            {
               slot.addEventListener(MouseEvent.CLICK, onSlot);
               slot.addEventListener(MouseEvent.ROLL_OVER, onSlotOver);
               slot.addEventListener(MouseEvent.ROLL_OUT, hideTooltip);
            }
            page.addChild(slot);
         }
         if (list.length == 0)
         {
            var none:TextField = FightSkin.label(balls ? "你没有亚比球了" : "没有可以使用的道具", 12, 0x2A6F9A, 0xFFFFFFFF, false, TextFormatAlign.CENTER, "宋体");
            none.x = PANEL_X + 71 - none.width / 2;
            none.y = PANEL_Y + 220;
            page.addChild(none);
         }
         if (balls) showCatchTip();
      }

      private function onSlotOver(e:MouseEvent):void
      {
         var s:SlotButton = e.currentTarget as SlotButton;
         var it:Item = s.data.item as Item;
         if (it) showTooltip(it.name, it.description, s.x - 196, s.y);
      }

      private function onSlot(e:MouseEvent):void
      {
         var s:SlotButton = e.currentTarget as SlotButton;
         if (!commandsOn || s.data == null) return;
         hideTooltip();
         setCommands(false);
         if (s.data.ball) PetClient.instance.catchPM(1, int(s.data.id));
         else PetClient.instance.useItem(int(s.data.id), 0);
      }

      /** By the wild 亚比: "捕捉难度: ★★" and whether now is the time. */
      private function showCatchTip():void
      {
         catchTip = new Sprite();
         catchTip.mouseEnabled = catchTip.mouseChildren = false;
         var g:Graphics = catchTip.graphics;
         FightSkin.frame(g, 0, 0, 216, 54, 12);
         g.lineStyle(1, 0x2C7FC0);
         g.beginFill(0x2C7FC0);
         g.drawRoundRect(6, 5, 86, 18, 8, 8);
         g.endFill();
         var head:TextField = FightSkin.label("捕捉难度:", 12, 0xFFFFFF, 0x15457A, true);
         head.x = 10;
         head.y = 5;
         catchTip.addChild(head);
         var stars:TextField = FightSkin.label("★★★★★".substr(0, catchStars), 13, 0xFFE24A, 0x9A6A00, true, TextFormatAlign.LEFT, "宋体");
         stars.x = 96;
         stars.y = 5;
         catchTip.addChild(stars);
         var weak:Boolean = hpOf(vs) <= maxHpOf(vs) * catchHp;
         var msg:TextField = FightSkin.label(!canCatch ? "这只亚比不能捕捉。" : (weak ? "最好的机会，快扔亚比球！" : "现在很难捕捉，先把它打得没力气吧！"), 12, 0x1D4F7A, 0xFFFFFFFF, false, TextFormatAlign.LEFT, "宋体");
         msg.x = 10;
         msg.y = 29;
         catchTip.addChild(msg);
         catchTip.x = FAR[0] - 160;
         catchTip.y = FAR[1] + 44;
         ui.addChild(catchTip);
      }

      /** 亚比: the bag, to change the 亚比 that fights (or must, after one fell). */
      private function petPage():void
      {
         var list:Array = me && me.battleView ? ((me.battleView.pmList as Array) || []).concat() : [];
         var activeId:int = int(view(me).i);
         // In the bag's own order (the 亚比 out is not moved to the top), as the 亚比背包 has them.
         var ord:Array = me && me.battleView && me.battleView.ord ? String(me.battleView.ord).split("#") : null;
         if (ord != null)
         {
            list.sort(function(a:Object, b:Object):int
            {
               var ia:int = ord.indexOf(String(a.pmSView.i)), ib:int = ord.indexOf(String(b.pmSView.i));
               return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
            });
         }
         for (var i:int = 0; i < list.length && i < 6; i++)
         {
            var s:Object = list[i].pmSView;
            var row:PetRow = new PetRow(s, int(s.i) == activeId);
            s.pick = int(s.c0) > 0 && int(s.i) != activeId;
            row.x = PANEL_X + 5;
            row.y = PANEL_Y + 14 + i * 48;
            row.addEventListener(MouseEvent.CLICK, onPetRow);
            page.addChild(row);
         }
         if (forcedSwitch)
         {
            var t:TextField = FightSkin.label("请选择出战的亚比", 12, 0xD0281E, 0xFFFFFF, true, TextFormatAlign.CENTER, "宋体");
            t.x = PANEL_X + 71 - t.width / 2;
            t.y = PANEL_Y + 14 + 6 * 48 - 2;
            page.addChild(t);
         }
      }

      private function onPetRow(e:MouseEvent):void
      {
         var row:PetRow = e.currentTarget as PetRow;
         if ((!commandsOn && !forcedSwitch) || switchSent || row.data.pick != true) return;
         switchSent = true;
         setCommands(false);
         PetClient.instance.switchPM(int(row.data.i));
      }

      private function onSkill(e:MouseEvent):void
      {
         var row:SkillRow = e.currentTarget as SkillRow;
         if (!commandsOn || row.data == null || row.pp <= 0) return;
         hideTooltip();
         if (team != null)
         {
            // 组队挑战 (the later SmallSkillMC.onClick): a skill for one foe (range 3) or one teammate (1)
            // is aimed with a click on it, unless only one stands that it can be for; the others (the
            // user, its whole side, the other side, all …) go at once.
            e.stopPropagation();
            var r:int = row.data.r != undefined ? int(row.data.r) : 3;
            var can:Array = r == 1 ? standingAt([0, 2, 4]) : r == 3 ? standingAt([1, 3, 5]) : [];
            if (can.length > 1)
            {
               startPick(int(row.data.id), r == 1);
               return;
            }
            if (can.length == 1)
            {
               if (r == 3) setTarget(can[0]);
               setCommands(false);
               PetClient.instance.useSkill(int(row.data.id), can[0]);
               return;
            }
         }
         setCommands(false);
         PetClient.instance.useSkill(int(row.data.id), tgt);
      }

      // ---------------------------------------------------------------- messages

      public function push(c:int, p:Object):void
      {
         queue.push([c, p]);
         if (!busy) next();
      }

      private function onReady():void
      {
         sound("x7005");
         later(0.2);
      }

      private function next():void
      {
         if (closed) return;
         busy = false;
         if (queue.length == 0) return;
         var m:Array = queue.shift();
         busy = true;
         try
         {
            handle(int(m[0]), m[1]);
         }
         catch (err:Error)
         {
            RLog.error("fight message " + m[0], err);
            later(0.1);
         }
      }

      private function later(seconds:Number = 0.35):void
      {
         TweenLite.delayedCall(seconds, next);
      }

      private function handle(c:int, p:Object):void
      {
         switch (c)
         {
            case 2401:
               auto = p.auto == true;
               if (auto || p.autoOff == true) showAutoButton();
               films = BossFilmConfig.get(int(p.boss));
               var opening:String = filmOf(BossFilmConfig.OPENING) ? BossFilmConfig.OPENING : BossFilmConfig.REVIVE;
               playFilm(opening, function():void
               {
                  sound("x7011");
                  if (team != null && p.desc) addServerLine(String(p.desc));
                  addLog("<font color='#B7DCFF'>第1回合</font>");
                  if (auto) addLog("<font color='#7FE0FF'>自动战斗仪开启中（还可以使用" + int(p.autoLeft) + "次）</font>");
                  newTurnClock();
                  setCommands(true);
                  later(0);
               });
               break;
            case 2411:
               useSkill(p);
               break;
            case 2417:
               changeForm(p);
               break;
            case 2412:
               addLines(p.desc);
               if (p.refused) { setCommands(true); later(0); break; }
               takeViews(p.pmmList as Array);
               // Mine, or the computer's 亚比 (its 高级活力豆 when out of PP: reqSId 1).
               var taker:int = int(p.reqSId);
               // My 道具 used: back to 战斗 (the skills) for the next turn.
               if (taker == 0 && current == "item") showPage("fight");
               // As the later battle screen: the movie over the 亚比, its HP number and bar meanwhile,
               // the next report when the movie ends.
               itemMovie(taker, int(p.itemId), int(p.hpInc), function():void { later(0.2); });
               refresh(true);
               break;
            case 2413:
               switchPet(p);
               break;
            case 2414:
               addLines(p.desc ? String(p.desc) : "成功逃跑了！");
               TweenLite.delayedCall(1.2, function():void { close({isEscape: true, isWin: false, raceId: int(p.raceId), id: int(p.id), myTeamRaceIdArr: []}); });
               break;
            case 2415:
               catchPet(p);
               break;
            case 2421:
               addLines(p.desc);
               takeViews(p.pmmList as Array);
               if (int(p.hpInc) < 0) float(int(p.slotId), String(int(p.hpInc)), 0xE8301E);
               else if (int(p.hpInc) > 0) float(int(p.slotId), "+" + int(p.hpInc), 0x3CC21E);
               var shown:Object = p;
               var rest:Function = function():void
               {
                  refresh(true);
                  faintIfDown(int(shown.slotId));
                  later(0.8);
               };
               // A 究极 form's rounds out (究极结束了): it goes back with its movie first.
               if (formOver() >= 0) formBack(formOver(), rest);
               else rest();
               break;
            case 2402:
               takeViews(p.pmmList as Array);
               if (formOver() >= 0)
               {
                  // Not seen with the round's end: as the next turn begins.
                  var again:Object = p;
                  formBack(formOver(), function():void { handle(2402, again); });
                  break;
               }
               refresh(true);
               playFilm(hpFilm(), function():void
               {
                  turn++;
                  // turnCount as well, as the later panels read it: the rounds over, as the later
                  // FightController counts them (from 0, one more at each BATTLE_NEXT_TURN): 机械星诺's 防御之门
                  // "再坚持X个回合" (5 - turnCount), 究极天天's 魄月武皇 (12 - turnCount).
                  CommonEventDispatcher.instance.dispatchEvent(new PetFightEvent(PetFightEvent.NEXT_TURN, {turn: turn, turnCount: turn - 1}));
                  addLog("<font color='#B7DCFF'>第" + turn + "回合</font>");
                  newTurnClock();
                  setCommands(hpOf(me) > 0);
                  if (current == "catch") showPage("catch");
                  later(0);
               });
               break;
            case 2422:
               takeViews(p.pmmList as Array);
               addLines(p.desc);
               forcedSwitch = true;
               switchSent = false;
               setCommands(false);
               showPage("pet");
               newTurnClock();
               later(0);
               break;
            case 2241:
               results.push(petName(me) + "获得了" + int(p.exp) + "点经验值。");
               later(0);
               break;
            case 2242:
               results.push(int(p.evolve) > 0 ? petName(me) + "升到了" + int(p.lv) + "级，进化了！" : petName(me) + "升到了" + int(p.lv) + "级！");
               later(0);
               break;
            case 2234:
               results.push("学会了新技能「" + p.name + "」！");
               later(0);
               break;
            case 2403:
               finish(p);
               break;
            default:
               later(0);
         }
      }

      // ---------------------------------------------------------------- the bosses' films

      private function filmOf(kind:String):String
      {
         return films != null && films[1][kind] != null ? String(films[1][kind]) : null;
      }

      /** The film the HP now call for (the boss under a quarter or a half, my 亚比 under a quarter), once each. */
      private function hpFilm():String
      {
         if (films == null) return null;
         var vsMax:int = Math.max(1, maxHpOf(vs));
         var myMax:int = Math.max(1, maxHpOf(me));
         if (hpOf(vs) > 0 && hpOf(vs) <= vsMax / 4 && filmOf(BossFilmConfig.QUARTER_HP) && !filmsPlayed[BossFilmConfig.QUARTER_HP])
         {
            filmsPlayed[BossFilmConfig.HALF_HP] = true;
            return BossFilmConfig.QUARTER_HP;
         }
         if (hpOf(vs) > 0 && hpOf(vs) <= vsMax / 2 && filmOf(BossFilmConfig.HALF_HP) && !filmsPlayed[BossFilmConfig.HALF_HP]) return BossFilmConfig.HALF_HP;
         if (hpOf(me) > 0 && hpOf(me) <= myMax / 4 && filmOf(BossFilmConfig.MY_QUARTER_HP) && !filmsPlayed[BossFilmConfig.MY_QUARTER_HP]) return BossFilmConfig.MY_QUARTER_HP;
         return null;
      }

      /** Play one of the boss's films over the battle, then go on (at once when there is none). */
      private function playFilm(kind:String, then:Function):void
      {
         var cls:String = kind ? filmOf(kind) : null;
         if (cls == null || closed) { then(); return; }
         filmsPlayed[kind] = true;
         cls = "mmo.petfight.boss." + cls;
         var done:Boolean = false;
         var finish:Function = function():void
         {
            if (done) return;
            done = true;
            if (film != null)
            {
               film.stop();
               if (film.parent) film.parent.removeChild(film);
               film = null;
            }
            if (!closed) then();
         };
         TweenLite.delayedCall(25, finish);
         var start:Function = function(...rest):void
         {
            if (done || closed) return;
            if (!ApplicationDomain.currentDomain.hasDefinition(cls)) { finish(); return; }
            try
            {
               film = new (getDefinitionByName(cls) as Class)() as MovieClip;
            }
            catch (err:Error)
            {
               RLog.error("boss film " + cls, err);
            }
            if (film == null) { finish(); return; }
            RLog.log("fight: boss film " + cls);
            film.mouseEnabled = film.mouseChildren = false;
            film.addFrameScript(film.totalFrames - 1, finish);
            addChild(film);
            film.gotoAndPlay(1);
         };
         if (ApplicationDomain.currentDomain.hasDefinition(cls)) start();
         else ResScheduler.getResource("bossfightmovie/boss" + films[0], start, "", function(...rest):void { finish(); });
      }

      private function faintIfDown(slot:int):void
      {
         var v:FightPetView = petViewOf(slot);
         if (v == null || v.fallen || hpOf(sideView(slot)) > 0) return;
         // A team battle: the fallen one's label goes with it (my own HUD stays).
         v.faint(function():void
         {
            var lab:DisplayObject = labelOf(slot);
            if (team != null && lab != null && hpOf(sideView(slot)) <= 0) lab.visible = false;
         });
      }

      /** The label of a place's 亚比 (the other side's at 1, a team battle's others at 2 to 5); null for mine. */
      private function labelOf(slot:int):DisplayObject
      {
         return slot == 1 ? vsTag : slot >= 2 ? tags[slot] as DisplayObject : null;
      }

      private function useSkill(p:Object):void
      {
         var att:int = int(p.reqSId);
         // The one it hits (a team battle: any place; one against one, the other side).
         // A team battle: as it says (a teammate too, SkillRange 1).
         var tar:int = p.tarSId != undefined && (team != null || int(p.tarSId) % 2 != att % 2) ? int(p.tarSId) : (att % 2 == 0 ? 1 : 0);
         // 混乱: the skill played as ever, but at the user itself (混乱中攻击了自己).
         var confHit:Boolean = p.confHit == true;
         if (confHit) tar = att;
         var attView:FightPetView = petViewOf(att);
         var tarView:FightPetView = petViewOf(tar);
         var lines:Array = String(p.desc || "").split("\n");
         var srt:int = int(p.srt);
         if (srt == 3)
         {
            addLines(p.desc);
            takeViews(p.pmmList as Array);
            refresh(true);
            faintIfDown(att);
            later(0.8);
            return;
         }
         var used:int = 0;
         while (used < lines.length && String(lines[used]).indexOf("使用了") < 0) used++;
         for (var i:int = 0; i <= used && i < lines.length; i++) addServerLine(lines[i]);
         if (p.name) callout(att, String(p.name));
         var pending:int = 2;
         var step:Function = function():void
         {
            if (--pending > 0) return;
            for each (var k:int in placesNow()) faintIfDown(k);
            later(0.5);
         };
         var impact:Function = function():void
         {
            addLines(p.desc, used + 1);
            takeViews(p.pmmList as Array);
            var eff:Number = p.eff != undefined ? Number(p.eff) : 1;
            var hitList:Array = p.hitDmg as Array;
            if (srt == 2) float(tar, "MISS", 0xFFFFFF);
            else if (hitList != null && hitList.length > 1)
            {
               // A 连击: its hits one after another; the turn goes on once they are shown.
               pending++;
               playHits(tar, hitList, p.hitCri as Array, eff, int(p.hpInc), step);
            }
            else if (int(p.hpInc) < 0) float(tar, (p.cri ? "暴击" : (eff > 1 ? "克制" : (eff < 1 ? "微弱" : ""))) + int(p.hpInc), p.cri ? 0xFFB01E : 0xE8301E, p.cri || eff > 1);
            else if (int(p.hpInc) > 0 && tar != att) float(tar, "+" + int(p.hpInc), 0x3CC21E);
            if (int(p.selfHpInc) > 0) float(att, "+" + int(p.selfHpInc), 0x3CC21E);
            else if (int(p.selfHpInc) < 0) float(att, String(int(p.selfHpInc)), 0xE8301E);
            refresh(true);
            if (srt != 2 && int(p.hpInc) < 0) tarView.hurt(step);
            else if (confHit && attView) attView.hurt(step);
            else step();
         };
         var blow:Function = function():void
         {
            attView.attack(int(p.k), function():void
            {
               // The hurt at the animation's "att" frame; the turn goes on when it is over.
               pending++;
               playEffect(int(p.id), att % 2 == 0, p.self == true, impact, int(p.ge), step, att, tar);
            }, step, SHAKE_SKILLS.indexOf(int(p.id)) >= 0 && p.cri != true ? shake : null);
         };
         // A 超奥义 (ao; mine as my view has it): its movie first, for either side's 亚比 (the later
         // UseSkill: AoYiConfig.getAoYiSkillId of the 亚比 using it, AoYiMovieHelper).
         var a:Object = aoyi();
         var isAoyi:Boolean = p.ao == true || (att == 0 && a != null && int(a.id) == int(p.id));
         if (isAoyi && attView) playAoyiMovie(attView.race, blow);
         else blow();
      }

      /**
       * RECONSTRUCTED. The movie over a 亚比 that took a 道具. The later battle screen of the game
       * plays one there after every 道具 (UseItemMovieHelper: pet/fightasyncres/reverthpmovie, or
       * revertppmovie for the 活力豆) and goes on to the next report when it ends; the 2013 movie
       * was in the lost battle module and the later one is not kept, so it is drawn here: a flash
       * round the 亚比, a column of light rising over it, rings spreading at its feet, sparks going
       * up (green crosses after the 体力糖 and the 药剂, blue drops after the 活力豆), the 亚比
       * glowing meanwhile; about two seconds.
       */
      private function itemMovie(slot:int, itemId:int, hpInc:int, done:Function):void
      {
         if (hpInc > 0) TweenLite.delayedCall(0.35, function():void { if (!closed) float(slot, "+" + hpInc, 0x3CC21E); });
         var pp:Boolean = PP_ITEMS.indexOf(itemId) >= 0;
         var main:uint = pp ? 0x2FA8FF : 0x3FD82C;
         var light:uint = pp ? 0xCFF0FF : 0xEEFFB8;
         var at:Array = placeAt(slot);
         var mv:Sprite = new Sprite();
         mv.x = at[0];
         mv.y = at[1];
         mv.mouseEnabled = mv.mouseChildren = false;
         var beam:Shape = new Shape(), flash:Shape = new Shape(), rings:Shape = new Shape(), sparks:Shape = new Shape();
         // Light adds up on the scene (bright on the dark 场地 too).
         beam.blendMode = flash.blendMode = sparks.blendMode = BlendMode.ADD;
         rings.filters = [new GlowFilter(main, 1, 10, 10, 3)];
         sparks.filters = [new GlowFilter(main, 1, 8, 8, 3)];
         mv.addChild(beam);
         mv.addChild(flash);
         mv.addChild(rings);
         mv.addChild(sparks);
         fxLayer.addChild(mv);
         var list:Array = [];
         for (var i:int = 0; i < 30; i++)
            list.push({x: (Math.random() - 0.5) * 130, y: -10 - Math.random() * 90, d: Math.random() * 0.55, r: 5 + Math.random() * 4, h: 100 + Math.random() * 80});
         var pet:FightPetView = petViewOf(slot);
         var was:Array = pet ? pet.filters : null;
         var glow:GlowFilter = new GlowFilter(light, 0, 18, 18, 3);
         var LEN:int = 1900;
         var t0:int = getTimer();
         var finished:Boolean = false;
         var ring:Function = function(g:Graphics, u:Number):void
         {
            if (u <= 0 || u >= 1) return;
            var r:Number = 26 + 90 * u;
            g.lineStyle(2 + 4 * (1 - u), light, 1 - u * u);
            g.drawEllipse(-r, -r * 0.3, r * 2, r * 0.6);
         };
         var tick:Function = function(e:Event = null):void
         {
            if (finished) return;
            var t:Number = closed ? 1 : Math.min(1, (getTimer() - t0) / LEN);
            // The column of light: rises over the first third, stays, fades over the last third.
            var g:Graphics = beam.graphics;
            g.clear();
            var up:Number = Math.min(1, t / 0.3), fade:Number = t < 0.65 ? 1 : (1 - t) / 0.35;
            var w:Number = 140 * Math.sqrt(up) * fade, tall:Number = 290 * up;
            if (w > 1 && tall > 1)
            {
               var m:Matrix = new Matrix();
               m.createGradientBox(w, tall * 1.1, 0, -w / 2, -tall);
               g.beginGradientFill(GradientType.RADIAL, [light, main, main], [0.75 * fade, 0.4 * fade, 0], [0, 130, 255], m);
               g.drawEllipse(-w / 2, -tall, w, tall * 1.1);
               g.endFill();
            }
            // The flash round the 亚比 as it takes the 道具.
            g = flash.graphics;
            g.clear();
            if (t < 0.35)
            {
               var f:Number = t / 0.35, fr:Number = 30 + 90 * f;
               var fm:Matrix = new Matrix();
               fm.createGradientBox(fr * 2, fr * 2, 0, -fr, -75 - fr);
               g.beginGradientFill(GradientType.RADIAL, [0xFFFFFF, light, main], [0.9 * (1 - f), 0.6 * (1 - f), 0], [0, 90, 255], fm);
               g.drawCircle(0, -75, fr);
               g.endFill();
            }
            g = rings.graphics;
            g.clear();
            ring(g, t * 1.6);
            ring(g, (t - 0.2) * 1.6);
            ring(g, (t - 0.4) * 1.6);
            g = sparks.graphics;
            g.clear();
            for each (var s:Object in list)
            {
               var u:Number = (t - s.d) / 0.45;
               if (u <= 0 || u >= 1) continue;
               var a:Number = Math.sin(Math.PI * u);
               var x:Number = s.x * (1 - 0.3 * u), y:Number = s.y - s.h * u, r:Number = s.r * (1 - 0.3 * u);
               if (pp)
               {
                  g.beginFill(u < 0.5 ? light : main, a);
                  g.drawCircle(x, y, r);
                  g.endFill();
               }
               else
               {
                  // A cross: two bars, each its own fill (one fill would leave their middle empty).
                  g.beginFill(u < 0.5 ? light : main, a);
                  g.drawRect(x - r * 0.35, y - r, r * 0.7, r * 2);
                  g.endFill();
                  g.beginFill(u < 0.5 ? light : main, a);
                  g.drawRect(x - r, y - r * 0.35, r * 2, r * 0.7);
                  g.endFill();
               }
            }
            if (pet)
            {
               glow.alpha = Math.sin(Math.PI * t);
               pet.filters = (was || []).concat([glow]);
            }
            if (t < 1) return;
            finished = true;
            mv.removeEventListener(Event.ENTER_FRAME, tick);
            if (mv.parent) mv.parent.removeChild(mv);
            if (pet) pet.filters = was || [];
            done();
         };
         mv.addEventListener(Event.ENTER_FRAME, tick);
         tick();
      }

      /**
       * A skill's animation: `hit` at its "att" frame (the blow lands, as the later UseSkill's
       * onStartAttEff shows the hurt then), `after` when it is over (the turn goes on).
       */
      private function playEffect(skillId:int, mine:Boolean, selfTarget:Boolean, hit:Function, generic:int = 0, after:Function = null, attSlot:int = -1, tarSlot:int = -1):void
      {
         var cls:String = "mmo.petfight.effect" + skillId;
         var finished:Boolean = false;
         var landed:Boolean = false;
         var fx:MovieClip;
         var guard:Timer = new Timer(5000, 1);
         var land:Function = function():void
         {
            if (landed) return;
            landed = true;
            hit();
         };
         var end:Function = function(... a):void
         {
            if (finished) return;
            finished = true;
            guard.stop();
            if (fx)
            {
               fx.stop();
               if (fx.parent) fx.parent.removeChild(fx);
            }
            land();
            if (after != null) after();
         };
         guard.addEventListener(TimerEvent.TIMER_COMPLETE, end);
         guard.start();
         var go:Function = function(... a):void
         {
            if (finished || closed) return;
            if (skillId <= 0 || !ApplicationDomain.currentDomain.hasDefinition(cls)) { end(); return; }
            var C:Class = getDefinitionByName(cls) as Class;
            fx = new C() as MovieClip;
            if (fx == null || fx.totalFrames < 2) { end(); return; }
            // A long one (the 刷屏 big skills) has its own frames' time and some to spare.
            guard.reset();
            guard.delay = Math.max(5000, fx.totalFrames * 1000 / 24 + 3000);
            guard.start();
            // Effects are drawn for the near 亚比 attacking the far one, and mirrored for the far side;
            // in the order of the later battle module's UseSkill.setEffectMovie: on the user (its own
            // skills, "move"), the whole screen unmirrored ("all_notflip": the 刷屏 big skills of the
            // 究极 and 超系 亚比, 月影无踪 …), the whole screen mirrored for the far side ("all"), the target.
            var A:Array = attSlot >= 0 ? placeAt(attSlot) : holder(mine), T:Array = tarSlot >= 0 ? placeAt(tarSlot) : holder(!mine);
            var labels:Array = fx.currentLabels;
            var isMove:Boolean = labelFrame("move", labels) > 0;
            var isAll:Boolean = labelFrame("all", labels) > 0;
            var isWhole:Boolean = labelFrame("all_notflip", labels) > 0;
            var flip:Boolean = !mine;
            if (isWhole && !isMove && !selfTarget)
            {
               fx.x = 0;
               fx.y = 0;
               flip = false;
            }
            else if (isAll && !isMove && !selfTarget)
            {
               fx.x = mine ? 0 : 960;
               fx.y = 0;
            }
            else if (isMove || selfTarget)
            {
               fx.x = A[0];
               fx.y = A[1];
               if (isMove)
               {
                  var p1:int = labelFrame("p1", labels), p2:int = labelFrame("p2", labels);
                  if (p1 > 0 && p2 > p1) fx.addFrameScript(p1 - 1, function():void
                  {
                     TweenLite.to(fx, p2 - p1, {x: T[0], y: T[1], useFrames: true});
                  });
               }
            }
            else
            {
               fx.x = T[0];
               fx.y = T[1];
            }
            if (flip) fx.scaleX = -1;
            fxLayer.addChild(fx);
            var attAt:int = labelFrame("att", labels);
            if (attAt > 0 && attAt < fx.totalFrames) fx.addFrameScript(attAt - 1, land);
            // One without the label (踏破大地, 霸绝一击 … 78 of the 2013 亚比's skills): the blow lands
            // on its second frame, as the game's UseSkill has it.
            else if (attAt <= 0) fx.addFrameScript(1, land);
            fx.addFrameScript(fx.totalFrames - 1, end);
            fx.gotoAndPlay(1);
         };
         // A skill with no animation of its own: the later client's generic one for its 属性 and kind
         // of blow (fightassets/effect100xxxxx, effect2000000x for blows on a whole side).
         var fallback:Function = function(e:* = null):void
         {
            if (finished || generic <= 0 || generic == skillId) { end(); return; }
            skillId = generic;
            cls = "mmo.petfight.effect" + generic;
            if (ApplicationDomain.currentDomain.hasDefinition(cls)) go();
            else ResScheduler.getResource("fightassets/effect" + generic, go, cls, function(e2:* = null):void { end(); });
         };
         if (skillId <= 0) fallback();
         else if (ApplicationDomain.currentDomain.hasDefinition(cls)) go();
         else ResScheduler.getResource("fightassets/effect" + skillId, go, cls, fallback);
      }

      private static function labelFrame(name:String, labels:Array):int
      {
         for each (var l:FrameLabel in labels) if (l.name == name) return l.frame;
         return 0;
      }

      private function switchPet(p:Object):void
      {
         var ext:Object = p.extInfo || {};
         addLines(ext.desc);
         if (ext.refused)
         {
            if (forcedSwitch) showPage("pet");
            else setCommands(true);
            later(0);
            return;
         }
         // The other player's 亚比 (a 亚比对战): his next one comes out behind; a teammate's beside mine.
         var place:int = p.playerInfo && p.playerInfo.battleView ? int(p.playerInfo.battleView.slotId) : 0;
         if (ext.foe == true || place != 0)
         {
            if (place == 0) place = 1;
            views[place] = p.playerInfo;
            if (place == 1) vs = p.playerInfo;
            var gone:FightPetView = petViewOf(place);
            var nv:FightPetView = makePetViewAt(place, function():void
            {
               if (gone) gone.dispose();
               refresh(false);
               sound("x7005");
               later(0.4);
            });
            pv[place] = nv;
            nv.alpha = 0;
            TweenLite.to(nv, 0.4, {alpha: 1});
            return;
         }
         var wasForced:Boolean = forcedSwitch || ext.forced == true;
         forcedSwitch = false;
         switchSent = false;
         me = p.playerInfo;
         views[0] = me;
         var old:FightPetView = myView;
         myView = makePetView(true, function():void
         {
            old.dispose();
            refresh(false);
            showPage("fight");
            sound("x7005");
            // A fallen 亚比 replaced: the turn begins for the new one (its time anew).
            if (wasForced) { newTurnClock(); setCommands(true); }
            later(0.4);
         });
         myView.alpha = 0;
         TweenLite.to(myView, 0.4, {alpha: 1});
      }

      private function catchPet(p:Object):void
      {
         addLines(p.desc);
         if (p.refused)
         {
            setCommands(true);
            later(0);
            return;
         }
         var ok:Boolean = int(p.pmId) > 0;
         if (ok) caught = p;
         var from:Array = holder(true), to:Array = holder(false);
         var ball:Sprite = new Sprite();
         var pic:Sprite = new Sprite();
         ball.addChild(pic);
         FightSkin.itemIcon(pic, int(p.itemId), 40);
         ball.x = from[0] - 30;
         ball.y = from[1] - 80;
         fxLayer.addChild(ball);
         TweenLite.to(ball, 0.6, {x: to[0], y: to[1] - 60, onComplete: function():void
         {
            if (ok)
            {
               sound("x7006");
               TweenLite.to(vsView, 0.5, {alpha: 0, scaleX: 0.2, scaleY: 0.2, onComplete: function():void
               {
                  TweenLite.to(ball, 0.15, {rotation: 20, onComplete: function():void
                  {
                     TweenLite.to(ball, 0.15, {rotation: -20, onComplete: function():void
                     {
                        TweenLite.to(ball, 0.15, {rotation: 0, onComplete: function():void { later(0.6); }});
                     }});
                  }});
               }});
            }
            else
            {
               sound("x7007");
               TweenLite.to(ball, 0.4, {alpha: 0, scaleX: 1.6, scaleY: 1.6, onComplete: function():void
               {
                  if (ball.parent) ball.parent.removeChild(ball);
                  later(0.3);
               }});
            }
         }});
      }

      // ---------------------------------------------------------------- the end

      private function finish(p:Object):void
      {
         // The last to fall, before the end is told.
         if (p.pmmList is Array) countFalls(p.pmmList as Array);
         setCommands(false);
         var win:Boolean = p.isWin == true;
         sound(win ? "x7009" : "x7010");
         // myFinalRaceId (PetFightEvent): the 亚比 that ended the fight; the 道馆 panels give their stone for their own.
         var bonus:Array = win && p.bn is Array ? p.bn as Array : [];
         var ended:Boolean = false;
         var done:Function = function():void
         {
            if (ended) return;
            ended = true;
            close({isWin: win, isCatched: p.isCatched == true, raceId: int(p.raceId), id: int(p.id), isEscape: false, myFinalRaceId: int(p.myFinalRaceId), hurt: int(p.hurt), myTeamRaceIdArr: p.myTeamRaceIdArr is Array ? p.myTeamRaceIdArr : []});
            showBonus(bonus);
         };
         if (p.isCatched && caught)
         {
            showCaught(caught, done);
            return;
         }
         var lines:Array = results.length ? results : (win ? ["战斗胜利！"] : ["你的亚比都倒下了……", "快打开亚比背包，带它们恢复体力吧！"]);
         if (p.pvp) lines = [win ? "战斗胜利！" : "战斗失败！"];
         // note (the revival's server): what the win brought besides, a boss's 亚比蛋.
         if (win && p.note) lines = lines.concat(String(p.note).split("\n"));
         // 自动战斗仪: its battles end by themselves, and the 亚比 have all back (the server's words).
         var healed:String = "自动战斗仪回复了亚比的全部状态。";
         if (String(p.desc || "").indexOf(healed) >= 0) lines = (results.length || win ? lines : ["你的亚比都倒下了……"]).concat([healed]);
         showResult(win, lines, done);
         // 自动战斗仪: its battles close by themselves.
         if (auto) TweenLite.delayedCall(2.5, function():void { if (resultDialog != null) resultDialog.close(); else done(); });
      }

      /**
       * What the win brought (bn: [{type, id, num}], a boss's 亚比蛋) in the 2013 MaterialGetPanel
       * of material/materialservice, after the battle is gone: "1 个 …亚比蛋 已经放入你的亚比孵化器".
       */
      private static function showBonus(bonus:Array):void
      {
         if (bonus.length == 0) return;
         try
         {
            var panel:IMaterialGetPanel = ServiceContainer.getService(IMaterialGetPanel) as IMaterialGetPanel;
            for each (var b:Object in bonus)
            {
               if (panel != null && int(b.num) > 0) panel.showPanel(int(b.type), int(b.id), int(b.num));
            }
         }
         catch (e:Error) { RLog.error("fight bonus", e); }
      }

      /** A dialog in the style of the 2011 panels: blue frame, orange title, 知道了. */
      private function dialog(title:String, w:int, h:int):Sprite
      {
         var box:Sprite = new Sprite();
         var g:Graphics = box.graphics;
         g.lineStyle(3, 0x2C7FC0);
         FightSkin.vgrad(g, w, h, 0x9ED8F6, 0x5DB0E2);
         g.drawRoundRect(0, 0, w, h, 26, 26);
         g.endFill();
         g.lineStyle(2, 0xFFFFFF, 0.9);
         FightSkin.vgrad(g, w - 20, h - 64, 0xEEF8FF, 0xCFE9F8, 52);
         g.drawRoundRect(10, 52, w - 20, h - 64, 16, 16);
         g.endFill();
         var t:TextField = FightSkin.label(title, 26, 0xFFE24A, 0xB2400A, true, TextFormatAlign.CENTER);
         t.filters = [new GlowFilter(0xB2400A, 1, 4, 4, 12), new GlowFilter(0xFFFFFF, 1, 3, 3, 6)];
         t.x = (w - t.width) / 2;
         t.y = 10;
         box.addChild(t);
         box.x = (960 - w) / 2;
         box.y = (560 - h) / 2 - 20;
         return box;
      }

      private function okButton(box:Sprite, w:int, h:int, onOk:Function):void
      {
         var ok:FightButton = new FightButton("知道了", 96, 32, 15, null, -1, true);
         ok.name = "fightOk";
         ok.x = (w - 96) / 2;
         ok.y = h - 46;
         ok.addEventListener(MouseEvent.CLICK, function(e:MouseEvent):void { onOk(); });
         box.addChild(ok);
      }

      /**
       * The end of a battle in the 2013 library's own message dialog (common_res_dialog's
       * MessageDialog_Icon with HELLO glad on a win, sad on a loss, and 知道了: NewDialog), as the
       * battle module's SuccessPanel and FailPanel drew it; onOk once it is closed.
       */
      private var resultDialog:ModalDialog;

      private function showResult(win:Boolean, lines:Array, onOk:Function):void
      {
         var md:ModalDialog = NewDialog.getMessageDialog(lines.join("\n"), null, null, win ? NewDialog.getSucceedIcon() : NewDialog.getFailIcon());
         resultDialog = md;
         md.addEventListener(ModalDialogEvent.CLOSE, function(e:ModalDialogEvent):void
         {
            if (resultDialog == md) resultDialog = null;
            onOk();
         });
         md.show();
      }

      /** 捕捉成功, after the 2011 panel: where it went, picture, name, level, 性格, stats. */
      private function showCaught(p:Object, onOk:Function):void
      {
         var w:int = 390, h:int = 330;
         var box:Sprite = dialog("捕捉成功", w, h);
         var pet:Object = p.pet && p.pet.pmSView ? p.pet.pmSView : {};
         var where:TextField = new TextField();
         where.defaultTextFormat = new TextFormat("宋体", 13, 0x7A3A00, true, null, null, null, null, TextFormatAlign.CENTER);
         where.width = w - 40;
         where.x = 20;
         where.y = 62;
         where.selectable = false;
         where.htmlText = "恭喜，你捕捉到的亚比已经放入 <font color='#E8301E'>" + (int(p.lc) == 1 ? "亚比背包" : "亚比仓库") + "</font> 中。";
         box.addChild(where);
         var picBox:Shape = new Shape();
         picBox.graphics.lineStyle(2, 0x7CB9D8);
         picBox.graphics.beginFill(0xFFFFFF);
         picBox.graphics.drawRoundRect(24, 92, 150, 150, 16, 16);
         picBox.graphics.endFill();
         box.addChild(picBox);
         var pic:Sprite = new Sprite();
         pic.x = 99;
         pic.y = 167;
         box.addChild(pic);
         FightSkin.petIcon(pic, int(p.raceId), 130, true);
         var s0:Array = String(pet.s0 || "0#0").split("#");
         var info:Array = [["名字", pet.nm || ""], ["等级", pet.lv || ""], ["性格", pet.ch || ""], ["体力", int(s0[0]) + int(s0[1])]];
         for (var i:int = 0; i < info.length; i++)
         {
            var row:TextField = new TextField();
            row.defaultTextFormat = new TextFormat("宋体", 14, 0x1D4F7A, true);
            row.selectable = false;
            row.width = 190;
            row.x = 188;
            row.y = 100 + i * 34;
            row.htmlText = info[i][0] + "：<font color='#E8301E'>" + info[i][1] + "</font>";
            box.addChild(row);
         }
         okButton(box, w, h, onOk);
         box.alpha = 0;
         popupLayer.addChild(box);
         TweenLite.to(box, 0.3, {alpha: 1});
      }

      public function close(result:Object = null):void
      {
         if (closed) return;
         endPick();
         closed = true;
         if (clockTimer != null) clockTimer.stop();
         removeEventListener(MouseEvent.MOUSE_MOVE, onPointer);
         removeEventListener(MouseEvent.ROLL_OUT, onPointer);
         SocketClient.instance.removeEventListener(SocketClientEvent.onPublicMessage, onChatHeard);
         SocketClient.instance.removeEventListener("revival_auto", onAutoReply);
         TweenLite.killDelayedCallsTo(next);
         for each (var v:FightPetView in pv) if (v) v.dispose();
         if (parent) parent.removeChild(this);
         LayerManager.switchLayer(LayerManager.BASE_LAYER, HangUpLevel.REMOVE);
         svc.onPanelClosed(result || {isEscape: true, myTeamRaceIdArr: []});
      }
   }
}
