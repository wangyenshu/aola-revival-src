package mmo.team
{
   import flash.display.DisplayObject;
   import flash.display.DisplayObjectContainer;
   import flash.display.InteractiveObject;
   import flash.display.MovieClip;
   import flash.display.SimpleButton;
   import flash.display.Sprite;
   import flash.display.Stage;
   import flash.events.Event;
   import flash.events.EventDispatcher;
   import flash.events.MouseEvent;
   import flash.events.TimerEvent;
   import flash.geom.Point;
   import flash.text.TextField;
   import flash.utils.Timer;
   import flash.utils.getDefinitionByName;
   import mmo.common.ModalDialog;
   import mmo.common.ModalDialogEvent;
   import mmo.common.dialog.NewDialog;
   import mmo.common.utils.panel.modaldialog.ModalDialogManager;
   import mmo.framework.comm.SocketClient;
   import mmo.framework.comm.SocketClientEvent;
   import mmo.interfaces.IShowPanel;
   import mmo.interfaces.InitServiceEvent;
   import mmo.interfaces.team.ITeamService;
   import mmo.interfaces.team.TeamInfo;
   import mmo.interfaces.team.TeamMemberInfo;
   import mmo.interfaces.team.TeamServiceEvent;
   import mmo.interfaces.team.UserTeamInfo;
   import mmo.loader.LoadingSpriteType;
   import mmo.loader.SimpleCustomLoader;
   import mmo.loader.layer.LayerManager;
   import mmo.play.player.PlayerManager;
   import mmo.play.player.PlayerManagerEvent;
   import mmo.play.player.sceneplayer.Player;
   import mmo.play.scene.SceneManager;
   import mmo.play.scene.SceneManagerEvent;
   import mmo.revival.RAvatar;
   import mmo.revival.RLog;
   import mmo.socketserver.data.User;

   /**
    * REBUILT team/team (TeamService, mmo.interfaces.team.ITeamService). The January 2013 module is
    * lost; its art is kept (team/team.swf, the copy served under the 2013 name: drawn in 2010, as the
    * 4399 guide of November 2010 shows the 组队 of the game). The bar's 组队 opens its menu: out of a
    * team 创建队伍, 加入队伍, 拒绝组队 / 开启组队 and 组队教学; a member 队伍信息 and 离开队伍; the
    * leader 邀请队员, 队伍管理 and 离开队伍. 邀请队员 and 加入队伍 ask for a click on a 小奥拉 in the
    * scene (the green arrow by the mouse meanwhile): the one invited, or the leader of the team to join,
    * answers in the window "XXXXX申请加入队伍，您接受吗？" (接受 / 拒绝), while the one who asks sees "你正在
    * 邀请 … 进行组队" and its 30 seconds. "X加入队伍" says who came. The leader has an "L" over his
    * head. 队伍管理 / 队伍信息 is team/teampanel (the later 奥拉小队, loaded when asked). The team is the
    * server's (social.ts, TeamExtension revival_team…); its members follow the leader (control Social).
    */
   public class TeamService extends EventDispatcher implements ITeamService
   {
      /** The server's team: {key, leader, members}, or null. */
      private var raw:Object;
      private var info:TeamInfo;
      private var _isRefuse:Boolean = false;
      private var button:TeamButtonArt;
      private var menu:MovieClip;
      private var picking:String;
      private var arrow:PickArrowArt;
      private var bar:InviteBarArt;
      private var barTimer:Timer;
      private var barLeft:int;
      private var inviting:String;
      private var dialogs:Array = [];

      public function TeamService()
      {
         super();
      }

      public function init():void
      {
         var sc:SocketClient = SocketClient.instance;
         sc.addEventListener("revival_team", onTeam);
         sc.addEventListener("revival_team_ask", onAsk);
         sc.addEventListener("revival_team_req", onRequest);
         sc.addEventListener("revival_team_denied", onDenied);
         sc.addEventListener("revival_team_invite", onInviteReply);
         sc.addEventListener("revival_team_request", onRequestReply);
         sc.addEventListener("revival_team_refuse", function(e:SocketClientEvent):void { _isRefuse = e.params.on == true; showMenuFrame(); });
         sc.addEventListener(SocketClientEvent.onUserVariablesUpdate, function(e:SocketClientEvent):void
         {
            var u:User = e.params.user as User;
            if (u != null) markLeader(u.getName());
         });
         PlayerManager.getInstance().addEventListener(PlayerManagerEvent.ENTER_ROOM, function(e:PlayerManagerEvent):void { markLeader(e.userName); });
         SceneManager.getInstance().addEventListener(SceneManagerEvent.SCENE_INITED, function(e:SceneManagerEvent):void { markAll(); });
         sc.sendXtMessage("TeamExtension", "revival_team", {});
         dispatchEvent(new InitServiceEvent(InitServiceEvent.onInited, {}));
      }

      // ------------------------------------------------------------ the team

      private function onTeam(e:SocketClientEvent):void
      {
         var old:Object = raw;
         raw = e.params.team;
         var me:String = SocketClient.instance.myUserName;
         var before:Array = old && old.members is Array ? old.members as Array : [];
         var after:Array = raw && raw.members is Array ? raw.members as Array : [];
         info = null;
         if (raw != null)
         {
            info = new TeamInfo(String(raw.key || raw.leader), String(raw.leader));
            for each (var n:String in after) info.addMember(new TeamMemberInfo(n, n));
         }
         // The one invited came (or the team is gone): no more waiting.
         if (inviting != null && (after.indexOf(inviting) >= 0 || raw == null)) closeBar();
         var name:String;
         if (old == null && raw != null) dispatchEvent(new TeamServiceEvent(TeamServiceEvent.onJoinTeam, {team: info}));
         for each (name in after)
         {
            if (before.indexOf(name) >= 0 || name == me) continue;
            if (old != null || after.length > 1) dispatchEvent(new TeamServiceEvent(TeamServiceEvent.onMemberJoin, {userName: name}));
            // "X加入队伍" (the window of the 4399 guide), to the others; the one who joined sees whose team.
            if (before.length > 0) NewDialog.showMessage(name + "加入队伍");
         }
         if (old == null && raw != null && after.length > 1 && raw.leader != me) NewDialog.showMessage("你加入了" + raw.leader + "的队伍");
         for each (name in before)
         {
            if (after.indexOf(name) >= 0 || name == me || raw == null) continue;
            dispatchEvent(new TeamServiceEvent(TeamServiceEvent.onMemberLeave, {userName: name}));
            NewDialog.showMessage(name + "离开了队伍");
         }
         if (old != null && raw == null) dispatchEvent(new TeamServiceEvent(TeamServiceEvent.onLeaveTeam, {}));
         if (e.params.msg) NewDialog.showMessage(String(e.params.msg));
         showMenuFrame();
         markAll();
      }

      public function getMyTeam():TeamInfo
      {
         return info;
      }

      public function isMember():Boolean
      {
         return info != null && info.leader != SocketClient.instance.myUserName;
      }

      public function isLeader():Boolean
      {
         return info != null && info.leader == SocketClient.instance.myUserName;
      }

      public function getUserTeam(name:String):UserTeamInfo
      {
         if (info != null && info.isTeamMember(name)) return new UserTeamInfo(info.key, info.leader, info.leader);
         return null;
      }

      public function createTeam():void
      {
         SocketClient.instance.sendXtMessage("TeamExtension", "revival_team_make", {});
      }

      public function invite(name:String):void
      {
         if (name == SocketClient.instance.myUserName) return NewDialog.showMessage("不能邀请自己哦。");
         inviting = name;
         SocketClient.instance.sendXtMessage("TeamExtension", "revival_team_invite", {name: name});
      }

      public function joinRequest(name:String):void
      {
         if (name == SocketClient.instance.myUserName) return NewDialog.showMessage("不能加入自己的队伍哦。");
         SocketClient.instance.sendXtMessage("TeamExtension", "revival_team_request", {name: name});
      }

      public function leaveTeam():void
      {
         SocketClient.instance.sendXtMessage("TeamExtension", "revival_team_leave", {});
      }

      public function deleteMember(name:String):void
      {
         SocketClient.instance.sendXtMessage("TeamExtension", "revival_team_kick", {name: name});
      }

      public function appointLeader(name:String):void
      {
         SocketClient.instance.sendXtMessage("TeamExtension", "revival_team_lead", {name: name});
      }

      public function refuseInvite(on:Boolean):void
      {
         _isRefuse = on;
         SocketClient.instance.sendXtMessage("TeamExtension", "revival_team_refuse", {on: on});
         showMenuFrame();
      }

      public function get isRefuse():Boolean
      {
         return _isRefuse;
      }

      public function cancelInviteRequest(name:String):void
      {
         closeBar();
      }

      public function cancelJoinRequest(name:String):void
      {
      }

      /** Not of this game's 组队 (the later team halls'): nothing to be ready for. */
      public function joinOrInviteReady(name:String):void
      {
      }

      public function getJoinOrInviteReady():Boolean
      {
         return false;
      }

      public function getJoinOrInvite():String
      {
         return "";
      }

      public function unReady():void
      {
      }

      public function showRoomTeamPanel(a:Sprite, b:Sprite, c:int = 5, d:Sprite = null, e:int = 5, f:int = -1, g:int = -1):void
      {
      }

      // ------------------------------------------------------------ the button and its menu

      /** The 组队 button with its menu, at the state given ("none", "member", "leader"; the bar's of 2013). */
      public function getTeamButton(state:String):MovieClip
      {
         makeButton();
         return button;
      }

      /** The bar's 组队 clicked (the rebuilt control bar): the menu over it, or away. */
      public function showMenu(anchor:DisplayObject):void
      {
         makeButton();
         if (menu == null) return;
         if (menu.parent != null)
         {
            closeMenu();
            return;
         }
         var top:DisplayObjectContainer = LayerManager.getBaseTop();
         var at:Point = top.globalToLocal(anchor.localToGlobal(new Point(0, -8)));
         menu.x = at.x;
         menu.y = at.y;
         top.addChild(menu);
         showMenuFrame();
         var stage:Stage = top.stage;
         if (stage != null) stage.addEventListener(MouseEvent.MOUSE_DOWN, onStageDown);
      }

      private function makeButton():void
      {
         if (button != null) return;
         button = new TeamButtonArt();
         menu = button.btnteampanel;
         if (button.btnTeam != null) button.btnTeam.addEventListener(MouseEvent.CLICK, function(e:MouseEvent):void { showMenu(button); });
         if (menu == null) return;
         menu.stop();
         menu.addEventListener(MouseEvent.CLICK, onMenu);
         // The menu stands on its own (over the bar), not in the button.
         if (menu.parent != null) menu.parent.removeChild(menu);
      }

      /** Out of a team: frame 1; a member: 2; the leader: 3. */
      private function showMenuFrame():void
      {
         if (menu == null) return;
         var f:int = info == null ? 1 : isLeader() ? 3 : 2;
         if (menu.currentFrame != f) menu.gotoAndStop(f);
         if (f == 1)
         {
            var refuse:DisplayObject = menu.getChildByName("btn_refuse");
            var open:DisplayObject = menu.getChildByName("btn_open");
            if (refuse != null) refuse.visible = !_isRefuse;
            if (open != null) open.visible = _isRefuse;
            var teach:MovieClip = menu.getChildByName("teachpanel") as MovieClip;
            if (teach != null && !teachShown) teach.visible = false;
            var tb:MovieClip = menu.getChildByName("btn_teach") as MovieClip;
            if (tb != null)
            {
               tb.gotoAndStop(teachShown ? 2 : 1);
               tb.buttonMode = true;
               tb.mouseChildren = false;
            }
         }
      }

      private var teachShown:Boolean;

      private function onMenu(e:MouseEvent):void
      {
         var t:DisplayObject = e.target as DisplayObject;
         while (t != null && t != menu && !(t is SimpleButton) && t.name.indexOf("btn") != 0) t = t.parent;
         if (t == null || t == menu) return;
         switch (t.name)
         {
            case "btn_create":
               closeMenu();
               createTeam();
               break;
            case "btn_join":
               closeMenu();
               startPick("join");
               break;
            case "btn_invite":
               closeMenu();
               if (info != null && info.teamLength >= 3) NewDialog.showFailMessage("你的队伍已经满人啦！");
               else startPick("invite");
               break;
            case "btn_refuse":
               refuseInvite(true);
               break;
            case "btn_open":
               refuseInvite(false);
               break;
            case "btn_teach":
               teachShown = !teachShown;
               var teach:MovieClip = menu.getChildByName("teachpanel") as MovieClip;
               if (teach != null) teach.visible = teachShown;
               showMenuFrame();
               break;
            // 组队教学: what each does (the 4399 guide's words).
            case "btn_teach_create":
               NewDialog.showMessage("你要当队长的话，就选择「创建队伍」。");
               break;
            case "btn_teach_invite":
               NewDialog.showMessage("选择「邀请队员」，然后点击场景中你想邀请的小奥拉，等到对方接受邀请加入队伍。你走到哪，你的队员就跟到哪。");
               break;
            case "btn_teach_join":
               NewDialog.showMessage("选择「加入队伍」，然后点击场景中队伍的队长，等队长接受你的申请。");
               break;
            case "btn_teach_leave":
               NewDialog.showMessage("选择「离开队伍」就不再跟着队长走了。");
               break;
            case "btn_manager":
            case "btn_manager2":
               closeMenu();
               showTeamPanel();
               break;
            case "btn_leave":
            case "btn_leave2":
               closeMenu();
               confirmLeave();
               break;
         }
      }

      private function onStageDown(e:MouseEvent):void
      {
         if (menu == null || menu.parent == null) return;
         var d:DisplayObject = e.target as DisplayObject;
         while (d != null)
         {
            if (d == menu || d.name == "btn_team") return;
            d = d.parent;
         }
         closeMenu();
      }

      private function closeMenu():void
      {
         if (menu != null && menu.parent != null) menu.parent.removeChild(menu);
         try { LayerManager.getBaseTop().stage.removeEventListener(MouseEvent.MOUSE_DOWN, onStageDown); } catch (err:Error) {}
      }

      private function confirmLeave():void
      {
         NewDialog.getCofirmDialog("是否要离开队伍？", function(d:ModalDialog):void
         {
            d.addEventListener(ModalDialogEvent.OK, function(ev:ModalDialogEvent):void { leaveTeam(); });
            d.show();
         });
      }

      /** 队伍管理 / 队伍信息: team/teampanel's 奥拉小队. */
      private function showTeamPanel():void
      {
         if (info == null) return;
         SimpleCustomLoader.loadSingleResource("team/teampanel", "mmo.team.teampanel.TeamPanel", LoadingSpriteType.DIALOG_WITHOUT_CANCLE, "正在加载……", function(p:IShowPanel):void
         {
            p.showPanel();
         }, this);
      }

      // ------------------------------------------------------------ choosing a 小奥拉 in the scene

      /** 邀请队员 (the 奥拉小队's): a click on a 小奥拉 in the scene. */
      public function pickToInvite():void
      {
         startPick("invite");
      }

      private function startPick(kind:String):void
      {
         picking = kind;
         var top:DisplayObjectContainer = LayerManager.getBaseTop();
         if (arrow == null)
         {
            arrow = new PickArrowArt();
            arrow.mouseEnabled = arrow.mouseChildren = false;
         }
         top.addChild(arrow);
         var stage:Stage = top.stage;
         var follow:Function = function(e:Event = null):void
         {
            if (arrow.parent == null) return;
            var p:Point = arrow.parent.globalToLocal(new Point(stage.mouseX, stage.mouseY));
            arrow.x = p.x + 14;
            arrow.y = p.y + 14;
         };
         follow();
         arrow.addEventListener(Event.ENTER_FRAME, follow);
         // A click on a 小奥拉 (ScenePlayer's hook): the one chosen. Anywhere else: no one.
         var C:Object = getDefinitionByName("mmo.play.player.sceneplayer.ScenePlayer");
         C.pick = function(name:String):void
         {
            var k:String = picking;
            endPick();
            if (k == "invite") invite(name);
            else if (k == "join") joinRequest(name);
         };
         var armed:Boolean = false;
         var cancel:Function = function(e:MouseEvent):void
         {
            if (!armed) return;
            stage.removeEventListener(MouseEvent.CLICK, cancel);
            if (picking != null) endPick();
         };
         stage.addEventListener(MouseEvent.CLICK, cancel);
         // Not the click that chose the menu's button.
         var t:Timer = new Timer(50, 1);
         t.addEventListener(TimerEvent.TIMER, function(e:TimerEvent):void { armed = true; });
         t.start();
      }

      private function endPick():void
      {
         picking = null;
         try { Object(getDefinitionByName("mmo.play.player.sceneplayer.ScenePlayer")).pick = null; } catch (err:Error) {}
         if (arrow != null && arrow.parent != null) arrow.parent.removeChild(arrow);
      }

      // ------------------------------------------------------------ inviting: 30 seconds

      private function onInviteReply(e:SocketClientEvent):void
      {
         if (int(e.params.res) == 1)
         {
            if (inviting != null) showBar(inviting);
            return;
         }
         inviting = null;
         if (e.params.msg) NewDialog.showFailMessage(String(e.params.msg));
      }

      private function onRequestReply(e:SocketClientEvent):void
      {
         if (int(e.params.res) == 1) NewDialog.showSucceedMessage(String(e.params.msg));
         else if (e.params.msg) NewDialog.showFailMessage(String(e.params.msg));
      }

      private function showBar(name:String):void
      {
         closeBar(false);
         inviting = name;
         bar = new InviteBarArt();
         var top:DisplayObjectContainer = LayerManager.getBaseTop();
         bar.x = Math.round((960 - 456) / 2);
         bar.y = 64;
         top.addChild(bar);
         if (bar.txt != null) bar.txt.htmlText = "<p align='center'><font face='SimSun' size='12' color='#ffffff'>你正在邀请 <font color='#ffff00'>" + esc(name) + "</font> 进行组队</font></p>";
         if (bar.close != null) bar.close.addEventListener(MouseEvent.CLICK, function(ev:MouseEvent):void { cancelInviteRequest(name); });
         barLeft = 30;
         tickBar();
         barTimer = new Timer(1000, 30);
         barTimer.addEventListener(TimerEvent.TIMER, function(ev:TimerEvent):void
         {
            barLeft--;
            if (barLeft <= 0) closeBar();
            else tickBar();
         });
         barTimer.start();
      }

      private function tickBar():void
      {
         if (bar == null) return;
         if (bar.progresstime != null) bar.progresstime.htmlText = "<p align='center'><font face='SimSun' size='12' color='#ffff00'>" + barLeft + "秒</font></p>";
         if (bar.progress != null) bar.progress.gotoAndStop(Math.max(1, Math.min(bar.progress.totalFrames, Math.round((30 - barLeft) / 30 * (bar.progress.totalFrames - 1)) + 1)));
      }

      private function closeBar(forget:Boolean = true):void
      {
         if (barTimer != null) barTimer.stop();
         barTimer = null;
         if (bar != null && bar.parent != null) bar.parent.removeChild(bar);
         bar = null;
         if (forget) inviting = null;
      }

      // ------------------------------------------------------------ asked: 接受 / 拒绝

      /** An invitation: "X邀请你加入队伍". */
      private function onAsk(e:SocketClientEvent):void
      {
         var leader:String = String(e.params.leader);
         ask(leader, leader + "邀请你加入队伍，您接受吗？", function(ok:Boolean):void
         {
            SocketClient.instance.sendXtMessage("TeamExtension", ok ? "revival_team_join" : "revival_team_deny", {leader: leader});
         });
      }

      /** 加入队伍 asked of my team (I lead it): "XXXXX申请加入队伍，您接受吗？". */
      private function onRequest(e:SocketClientEvent):void
      {
         var name:String = String(e.params.name);
         ask(name, name + "申请加入队伍，您接受吗？", function(ok:Boolean):void
         {
            SocketClient.instance.sendXtMessage("TeamExtension", "revival_team_accept", {name: name, ok: ok});
         });
      }

      private function onDenied(e:SocketClientEvent):void
      {
         var name:String = String(e.params.name);
         if (e.params.req) NewDialog.showMessage(e.params.msg ? String(e.params.msg) : name + "拒绝了你的入队申请。");
         else
         {
            if (inviting == name) closeBar();
            NewDialog.showMessage(name + "拒绝了你的组队邀请。");
         }
      }

      private function ask(who:String, text:String, answer:Function):void
      {
         var d:ApplyDialogArt = new ApplyDialogArt();
         var done:Boolean = false;
         var close:Function = function(ok:Boolean):void
         {
            if (done) return;
            done = true;
            ModalDialogManager.getInstance().removeModalDialog(d);
            answer(ok);
         };
         if (d.txttip != null) d.txttip.text = text;
         if (d.btnaccept != null) d.btnaccept.addEventListener(MouseEvent.CLICK, function(ev:MouseEvent):void { close(true); });
         if (d.btndeny != null) d.btndeny.addEventListener(MouseEvent.CLICK, function(ev:MouseEvent):void { close(false); });
         if (d.btnclose != null) d.btnclose.addEventListener(MouseEvent.CLICK, function(ev:MouseEvent):void { close(false); });
         if (d.dragArea != null)
         {
            d.dragArea.addEventListener(MouseEvent.MOUSE_DOWN, function(ev:MouseEvent):void { d.startDrag(); });
            d.dragArea.addEventListener(MouseEvent.MOUSE_UP, function(ev:MouseEvent):void { d.stopDrag(); });
         }
         // The one who asks, his head in the frame (headmask its mask).
         if (d.headmask != null)
         {
            var head:Sprite = new Sprite();
            head.x = d.headmask.x;
            head.y = d.headmask.y;
            d.addChildAt(head, d.getChildIndex(d.headmask));
            head.mask = d.headmask;
            RAvatar.show(who, head, function(s:Sprite, b:*):Boolean
            {
               var k:Number = 84 / Math.max(1, b.height * 0.45);
               s.scaleX = s.scaleY = k;
               s.x = 42 - (b.x + b.width / 2) * k;
               s.y = 6 - b.y * k;
               return true;
            });
         }
         ModalDialogManager.getInstance().addModalDialog(d);
         // Not answered in 30 seconds: as 拒绝.
         var t:Timer = new Timer(30000, 1);
         t.addEventListener(TimerEvent.TIMER, function(ev:TimerEvent):void { close(false); });
         t.start();
      }

      // ------------------------------------------------------------ the leader's "L"

      private function markAll():void
      {
         var list:Object = PlayerManager.getInstance().playerList;
         for (var name:String in list) markLeader(name);
      }

      private function markLeader(name:String):void
      {
         try
         {
            var p:Player = PlayerManager.getInstance().getPlayer(name) as Player;
            if (p == null) return;
            var u:User = SocketClient.instance.activeRoom ? SocketClient.instance.activeRoom.getUser(name) : null;
            var lead:Boolean = u != null && int(u.getVariable("tl")) == 1;
            if (lead) p.addTopIcon("teamLeader", new LeaderMarkArt());
            else p.removeTopIcon("teamLeader");
         }
         catch (err:Error)
         {
            RLog.error("team mark " + name, err);
         }
      }

      private static function esc(s:String):String
      {
         return s.split("&").join("&amp;").split("<").join("&lt;").split(">").join("&gt;");
      }
   }
}
