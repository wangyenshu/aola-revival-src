package mmo.team.teampanel
{
   import flash.display.DisplayObject;
   import flash.display.MovieClip;
   import flash.display.SimpleButton;
   import flash.display.Sprite;
   import flash.events.MouseEvent;
   import flash.text.TextField;
   import mmo.common.ModalDialog;
   import mmo.common.ModalDialogEvent;
   import mmo.common.dialog.NewDialog;
   import mmo.common.utils.panel.modaldialog.ModalDialogManager;
   import mmo.common.utils.tips.TipsManager;
   import mmo.framework.comm.SocketClient;
   import mmo.interfaces.IShowPanel;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.IService;
   import mmo.interfaces.team.ITeamService;
   import mmo.interfaces.team.TeamInfo;
   import mmo.interfaces.team.TeamMemberInfo;
   import mmo.interfaces.team.TeamServiceEvent;
   import mmo.revival.RAvatar;

   /**
    * REBUILT team/teampanel's 奥拉小队 (队伍管理 for the leader, 队伍信息 for a member), on the art of
    * the later module (2016; the 2013 panel is lost): each member in his frame with his avatar and
    * name, the leader in the first; over a member the mouse shows 查看信息, and to the leader 任命队长
    * and 踢出队伍; 邀请队员 (the leader's) and 离开队伍. The later 暂离 / 召唤归队 (of the later team
    * halls) are not of this game and stay hidden. As the later panel (TeamPanel) has it.
    */
   public class TeamPanel extends MovieClip implements IShowPanel
   {
      private static const DIS:Array = [0, 241.3, 451.25];
      private static const OPERATE:Array = ["cheakMsg", "changeLeader", "tick"];

      public var btnClose:SimpleButton;
      public var btnInvite:SimpleButton;
      public var btnLeave:SimpleButton;
      public var btncall:SimpleButton;
      public var btngone:SimpleButton;
      public var btnreturn:SimpleButton;
      public var changeLeader:SimpleButton;
      public var cheakMsg:SimpleButton;
      public var tick:SimpleButton;
      public var choose1:MovieClip;
      public var choose2:MovieClip;
      public var choose3:MovieClip;
      public var mcleave2:MovieClip;
      public var mcleave3:MovieClip;
      public var member1:MovieClip;
      public var member2:MovieClip;
      public var member3:MovieClip;
      public var name1:TextField;
      public var name2:TextField;
      public var name3:TextField;

      private var team:ITeamService;
      private var names:Array = [];
      private var target:int;
      private var xs:Object = {};

      public function TeamPanel()
      {
         super();
         team = ServiceContainer.getService(ITeamService) as ITeamService;
         for each (var n:String in ["btncall", "btngone", "btnreturn", "mcleave2", "mcleave3"])
         {
            var d:DisplayObject = getChildByName(n);
            if (d != null) d.visible = false;
         }
         for each (n in OPERATE)
         {
            d = getChildByName(n);
            if (d != null) xs[n] = d.x;
         }
         if (btnClose) btnClose.addEventListener(MouseEvent.CLICK, function(e:MouseEvent):void { close(); });
         if (btnLeave) btnLeave.addEventListener(MouseEvent.CLICK, onLeave);
         if (btnInvite) btnInvite.addEventListener(MouseEvent.CLICK, onInvite);
         if (cheakMsg) cheakMsg.addEventListener(MouseEvent.CLICK, onCard);
         if (changeLeader) changeLeader.addEventListener(MouseEvent.CLICK, onLead);
         if (tick) tick.addEventListener(MouseEvent.CLICK, onTick);
         try
         {
            TipsManager.getInstance().addTips(cheakMsg, "查看信息");
            TipsManager.getInstance().addTips(changeLeader, "任命队长");
            TipsManager.getInstance().addTips(tick, "踢出队伍");
         }
         catch (e:Error) {}
         for (var i:int = 1; i <= 3; i++)
         {
            var m:MovieClip = getChildByName("member" + i) as MovieClip;
            if (m != null) m.addEventListener(MouseEvent.ROLL_OVER, onOver);
         }
         fill();
         if (team != null)
         {
            team.addEventListener(TeamServiceEvent.onMemberJoin, refill);
            team.addEventListener(TeamServiceEvent.onMemberLeave, refill);
            team.addEventListener(TeamServiceEvent.onLeaveTeam, closeOn);
         }
      }

      public function showPanel():void
      {
         ModalDialogManager.getInstance().addModalDialog(this);
      }

      private function refill(e:TeamServiceEvent):void
      {
         fill();
      }

      private function closeOn(e:TeamServiceEvent):void
      {
         close();
      }

      private function fill():void
      {
         names = [];
         var info:TeamInfo = team != null ? team.getMyTeam() : null;
         if (info == null)
         {
            close();
            return;
         }
         // The leader in the first frame, then the others.
         names.push(info.leader);
         for each (var mi:TeamMemberInfo in info.members) if (mi.userName != info.leader) names.push(mi.userName);
         for (var i:int = 1; i <= 3; i++)
         {
            var t:TextField = getChildByName("name" + i) as TextField;
            if (t != null) t.text = names[i - 1] != null ? String(names[i - 1]) : "";
            var m:MovieClip = getChildByName("member" + i) as MovieClip;
            if (m == null) continue;
            var old:DisplayObject = m.getChildByName("avatar");
            if (old != null) m.removeChild(old);
            if (names[i - 1] == null) continue;
            var holder:Sprite = new Sprite();
            holder.name = "avatar";
            holder.mouseEnabled = holder.mouseChildren = false;
            m.addChild(holder);
            // Where the later panel put its avatars (0.3 / 0.35 at 89, 155).
            RAvatar.show(String(names[i - 1]), holder, function(s:Sprite, b:*):Boolean
            {
               s.scaleX = 0.3;
               s.scaleY = 0.35;
               s.x = 89;
               s.y = 155.45;
               return true;
            });
         }
         if (btnInvite) btnInvite.visible = info.leader == SocketClient.instance.myUserName;
         operate(false);
      }

      private function onOver(e:MouseEvent):void
      {
         target = int(String(DisplayObject(e.currentTarget).name).charAt(6));
         for (var i:int = 1; i <= 3; i++)
         {
            var c:MovieClip = getChildByName("choose" + i) as MovieClip;
            if (c != null) c.visible = i == target && names[i - 1] != null && names[i - 1] != SocketClient.instance.myUserName;
         }
         if (names[target - 1] == null || names[target - 1] == SocketClient.instance.myUserName)
         {
            operate(false);
            return;
         }
         operate(true);
      }

      /** The buttons over the member under the mouse: 查看信息; and to the leader 任命队长, 踢出队伍. */
      private function operate(on:Boolean):void
      {
         var lead:Boolean = team != null && team.isLeader();
         for each (var n:String in OPERATE)
         {
            var d:DisplayObject = getChildByName(n);
            if (d == null) continue;
            d.visible = on && (n == "cheakMsg" || lead);
            d.x = Number(xs[n]) + (on ? Number(DIS[target - 1]) : 0);
         }
         if (!on)
         {
            for (var i:int = 1; i <= 3; i++)
            {
               var c:MovieClip = getChildByName("choose" + i) as MovieClip;
               if (c != null) c.visible = false;
            }
         }
      }

      private function who():String
      {
         return target > 0 ? names[target - 1] : null;
      }

      private function onCard(e:MouseEvent):void
      {
         var name:String = who();
         if (name == null) return;
         ServiceContainer.instance.tryGetService("UserCardService", function(svc:IService, o:Object):void
         {
            Object(svc).showUserCard(name, 1);
         });
      }

      private function onLead(e:MouseEvent):void
      {
         var name:String = who();
         if (name == null || team == null) return;
         if (name == SocketClient.instance.myUserName) return NewDialog.showMessage("你自己就是队长！！");
         team.appointLeader(name);
         close();
      }

      private function onTick(e:MouseEvent):void
      {
         var name:String = who();
         if (name == null || team == null) return;
         NewDialog.getCofirmDialog("是否要踢掉该队员？", function(d:ModalDialog):void
         {
            d.addEventListener(ModalDialogEvent.OK, function(ev:ModalDialogEvent):void
            {
               team.deleteMember(name);
               close();
            });
            d.show();
         });
      }

      private function onLeave(e:MouseEvent):void
      {
         NewDialog.getCofirmDialog("是否要离开队伍？", function(d:ModalDialog):void
         {
            d.addEventListener(ModalDialogEvent.OK, function(ev:ModalDialogEvent):void
            {
               if (team != null) team.leaveTeam();
               close();
            });
            d.show();
         });
      }

      private function onInvite(e:MouseEvent):void
      {
         var info:TeamInfo = team != null ? team.getMyTeam() : null;
         if (info != null && info.teamLength >= 3) return NewDialog.showFailMessage("你的队伍已经满人啦！");
         close();
         // 邀请队员 as from the menu: a click on a 小奥拉 in the scene.
         if (team != null && Object(team).hasOwnProperty("pickToInvite")) Object(team).pickToInvite();
      }

      private function close():void
      {
         if (team != null)
         {
            team.removeEventListener(TeamServiceEvent.onMemberJoin, refill);
            team.removeEventListener(TeamServiceEvent.onMemberLeave, refill);
            team.removeEventListener(TeamServiceEvent.onLeaveTeam, closeOn);
         }
         if (parent != null) ModalDialogManager.getInstance().removeModalDialog(this);
      }
   }
}
