package mmo.control
{
   import flash.display.DisplayObject;
   import flash.display.DisplayObjectContainer;
   import flash.display.MovieClip;
   import flash.display.Sprite;
   import flash.events.Event;
   import flash.filters.DropShadowFilter;
   import flash.filters.GlowFilter;
   import flash.geom.Rectangle;
   import flash.text.TextField;
   import flash.text.TextFormat;
   import flash.utils.Dictionary;
   import flash.utils.getQualifiedClassName;
   import flash.events.MouseEvent;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.pet.fight.IPetFight;
   import mmo.interfaces.pet.peticon.PetIconContainer;
   import mmo.interfaces.team.ITeamService;
   import mmo.interfaces.team.TeamInfo;
   import mmo.interfaces.pet.peticon.PetIconEvent;
   import mmo.interfaces.pet.peticon.PetIconType;
   import mmo.loader.layer.LayerManager;
   import mmo.revival.RIcon;
   import mmo.revival.RLog;

   /**
    * REVIVAL. The 幻灵之域 panels of later files, as they were in 2012 (the 道馆 of November 2012).
    *
    * Their copies are of 2014–15: 命运玩偶, 玩偶迷阵, 我的伙伴我做主 and the 踢馆 of 幻冥 and 幻光
    * carry the 最后一周 badge of the activities' last week then, and the two 踢馆 show and name the
    * masters' 超系 forms (幻·夜冥, 幻·耀光). When such a panel comes out, the badge is taken away and
    * the 踢馆's picture and title are the 2012 master's: its big picture (peticon …_L) where the
    * 超系 one stood, and 踢馆！挑战幻冥！ / 踢馆！挑战幻光！. The parts are the panels' own children
    * by their place (the files are fixed: FILES.jsonl), checked by the count of children.
    */
   public class PanelPatches
   {
      /** class: [children, badge, picture, title, 亚比, title text]. */
      private static const PANELS:Object = {
         "mmo.activity121122.fate.huanmingchallenge.panel::HuanMingChallengePanel": [73, 60, 1, 24, 1309, "踢馆！挑战幻冥！"],
         "mmo.activity121122.huanguang.challenge.challengepanel::ChallengePanel": [52, 49, 4, 8, 1307, "踢馆！挑战幻光！"],
         "mmo.activity121122.myfriends::MFMainPanel": [72, 71],
         "mmo.activity121122.fate.fatedoll::FateDollMainPanel": [40, 30],
         "mmo.activity121122.fate.dollmaze::DollMazeMainPanel": [62, 61]
      };

      private static var done:Dictionary = new Dictionary(true);

      public static function install():void
      {
         var stage:DisplayObjectContainer = LayerManager.stage;
         if (stage == null) return;
         stage.addEventListener(Event.ADDED, onAdded, true);
         stage.addEventListener(Event.ADDED_TO_STAGE, onAdded, true);
      }

      private static function onAdded(e:Event):void
      {
         var c:DisplayObjectContainer = e.target as DisplayObjectContainer;
         if (c == null || done[c]) return;
         if (c is MovieClip && pagedFilm(MovieClip(c))) return;
         var cls:String = getQualifiedClassName(c);
         if (cls.indexOf("mmo.activity121122.") != 0) return;
         var p:Array = PANELS[cls] as Array;
         if (p == null) return;
         done[c] = true;
         try { patch(c, p); }
         catch (err:Error) { RLog.error("panel patch " + cls, err); }
         if (cls == LIGHT_CHALLENGE) alone(c);
      }

      private static const LIGHT_CHALLENGE:String = "mmo.activity121122.huanguang.challenge.challengepanel::ChallengePanel";

      /**
       * 踢馆！挑战幻光 alone: the panel asks for a team of two (TeamMemberLessPanel); a player of the
       * revival, often the only one, takes 菲莉 (of this 道馆) with him, whom the server puts beside him
       * (lightgym.ts): the 挑战 button starts the fight as the panel's does for a team.
       */
      private static function alone(c:DisplayObjectContainer):void
      {
         var btn:DisplayObject = c.getChildByName("btnChalleng");
         if (btn == null) return;
         btn.addEventListener(MouseEvent.CLICK, function(e:MouseEvent):void
         {
            var team:ITeamService = ServiceContainer.getService(ITeamService) as ITeamService;
            var mine:TeamInfo = team != null ? team.getMyTeam() : null;
            if (mine != null && mine.teamLength > 1) return;
            e.stopImmediatePropagation();
            var fight:IPetFight = ServiceContainer.getService(IPetFight) as IPetFight;
            if (fight != null) fight.fightWithPetByRaceId(12567, -1, true, false, 1278);
         }, false, 100);
      }

      /**
       * A film of pages (a few frames turned by its 上一页 / 下一页: 音弗欢乐颂's first film …), which its
       * panel starts with gotoAndPlay(1) and whose first frame stops it. Ruffle does not run that frame's
       * script for a film just made (it plays through its pages at once, and its panel closes it at the
       * last): it is stopped on its first page as it comes out.
       */
      private static function pagedFilm(mc:MovieClip):Boolean
      {
         if (mc.totalFrames < 2 || mc.totalFrames > 30) return false;
         if (!/movie|cartoon|comic/i.test(getQualifiedClassName(mc))) return false;
         if (mc.getChildByName("btnNext") == null && mc.getChildByName("btnnext") == null && mc.getChildByName("btnPrev") == null && mc.getChildByName("btnPre") == null) return false;
         done[mc] = true;
         if (mc.currentFrame <= 2) mc.gotoAndStop(1);
         return true;
      }

      private static function patch(c:DisplayObjectContainer, p:Array):void
      {
         if (c.numChildren != int(p[0]))
         {
            RLog.log("panel patch: " + getQualifiedClassName(c) + " has " + c.numChildren + " parts, not " + p[0]);
            return;
         }
         hide(c.getChildAt(int(p[1])));
         if (p.length < 6) return;
         var pic:DisplayObject = c.getChildAt(int(p[2]));
         var title:DisplayObject = c.getChildAt(int(p[3]));
         var box:Rectangle = pic.getBounds(c);
         var tb:Rectangle = title.getBounds(c);
         hide(pic);
         hide(title);
         var holder:Sprite = new Sprite();
         holder.mouseEnabled = holder.mouseChildren = false;
         c.addChildAt(holder, c.getChildIndex(pic) + 1);
         var icon:PetIconContainer = RIcon.container(int(p[4]), PetIconType.LARGE, false);
         holder.addChild(icon);
         icon.addEventListener(PetIconEvent.ON_ICON_LOADED, function(ev:Event):void
         {
            var ib:Rectangle = icon.getBounds(icon);
            if (ib.width < 1 || ib.height < 1) return;
            var k:Number = Math.min(box.width / ib.width, box.height / ib.height);
            icon.scaleX = icon.scaleY = k;
            icon.x = box.x + box.width / 2 - (ib.x + ib.width / 2) * k;
            icon.y = box.bottom - ib.bottom * k;
         });
         icon.startLoad();
         var t:TextField = new TextField();
         t.defaultTextFormat = new TextFormat("黑体", Math.max(14, Math.min(24, Math.round(tb.height * 0.75))), 0xFFD24A, true);
         t.autoSize = "left";
         t.selectable = false;
         t.mouseEnabled = false;
         t.text = String(p[5]);
         t.filters = [new GlowFilter(0x7A1E00, 1, 4, 4, 10), new DropShadowFilter(2, 90, 0x3A0A00, 0.8, 2, 2, 2)];
         t.x = tb.x + (tb.width - t.width) / 2;
         t.y = tb.y + (tb.height - t.height) / 2;
         c.addChildAt(t, c.getChildIndex(title) + 1);
      }

      private static function hide(d:DisplayObject):void
      {
         if (d == null) return;
         d.visible = false;
      }
   }
}
