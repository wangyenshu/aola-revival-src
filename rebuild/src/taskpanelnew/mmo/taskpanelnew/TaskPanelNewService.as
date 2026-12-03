package mmo.taskpanelnew
{
   import flash.display.BitmapData;
   import flash.display.DisplayObject;
   import flash.display.DisplayObjectContainer;
   import flash.display.MovieClip;
   import flash.display.GradientType;
   import flash.display.Graphics;
   import flash.display.Shape;
   import flash.display.Sprite;
   import flash.events.EventDispatcher;
   import flash.events.MouseEvent;
   import flash.filters.DropShadowFilter;
   import flash.filters.GlowFilter;
   import flash.geom.Matrix;
   import flash.geom.Rectangle;
   import flash.system.ApplicationDomain;
   import flash.text.TextField;
   import flash.text.TextFieldAutoSize;
   import flash.text.TextFormat;
   import flash.utils.getDefinitionByName;
   import mmo.interfaces.InitServiceEvent;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.task.ITaskPanelNewService;
   import mmo.interfaces.task.ITaskService;
   import mmo.interfaces.task.TaskEvent;
   import mmo.interfaces.task.TaskEventDispatcher;
   import mmo.interfaces.task.data.TaskStarter;
   import mmo.loader.layer.LayerManager;
   import mmo.loader.scheduler.ResScheduler;
   import mmo.play.scene.SceneExtInfo;
   import mmo.play.scene.SceneManager;

   /**
    * REBUILT task/taskpanelnew (ServiceConfig "TaskPanelNewService"): the
    * 任务 button at the top right (its original art, mmo.taskicon.TaskIcon of
    * task/taskicon) and the 任务 panel. The 2013 panel is lost; this one is drawn as it looked
    * (the two tabs 最新探索 and 奥拉历险 at the top left; below them the list, each place with its
    * areas and each area with its quests, a quest marked new when it can start, a lock while the one
    * before it is not done; on the right the quest's own pictures from taskpanel/tp<id> (the task,
    * and while it is being done the current step; for the story quests the classes the later
    * TaskPanelResDefine names), 现在GO就去 and its 任务奖励). GO takes the player to where the quest
    * begins or goes on (its picture's own 前往 when it has one), telling the scene which quest
    * brought him (extInfo taskIdFromTP, as the 2013 task transport did). The order: QuestBook.
    */
   public class TaskPanelNewService extends EventDispatcher implements ITaskPanelNewService
   {
      private var icon:Sprite;
      private var panel:Sprite;
      /** The task shown last: a picture loaded for one shown before it is left out. */
      private var shown:int;
      private var badge:Sprite;

      public function TaskPanelNewService()
      {
         super();
      }

      public function init():void
      {
         // One 任务 button: a later module asking for the service again
         // (homes of 2015–2020 look it up) made a second one over the first.
         var had:Sprite = LayerManager.getBaseControl().getChildByName("taskIcon") as Sprite;
         if (had != null)
         {
            icon = had;
            dispatchEvent(new InitServiceEvent(InitServiceEvent.onInited, {}));
            return;
         }
         icon = new Sprite();
         icon.name = "taskIcon";
         icon.x = 912;
         icon.y = 8;
         icon.buttonMode = true;
         // The button's art (task/taskicon) is a picture here: its own click
         // asks the lost TaskPanelFacade, which said 这个功能还在修复中.
         icon.mouseChildren = false;
         LayerManager.getBaseControl().addChild(icon);
         var cls:String = "mmo.taskicon.TaskIcon";
         ResScheduler.getResource("task/taskicon", function(o:*):void
         {
            if (!ApplicationDomain.currentDomain.hasDefinition(cls)) return;
            var art:Class = getDefinitionByName(cls) as Class;
            for (var i:int = 0; i < icon.numChildren; i++) if (icon.getChildAt(i) is art) return;
            icon.addChildAt(new art() as DisplayObject, 0);
         }, cls);
         icon.addEventListener(MouseEvent.CLICK, function(e:MouseEvent):void
         {
            e.stopPropagation();
            showBadge(false);
            showPanel();
         });
         icon.addEventListener(MouseEvent.MOUSE_DOWN, function(e:MouseEvent):void { e.stopPropagation(); });
         TaskEventDispatcher.instance.addEventListener(TaskEvent.ON_USER_TASK_ADD, function(e:TaskEvent):void { showBadge(true); });
         dispatchEvent(new InitServiceEvent(InitServiceEvent.onInited, {}));
      }

      /** A small "!" on the button when a task or step has started. */
      private function showBadge(on:Boolean):void
      {
         if (badge != null && badge.parent) badge.parent.removeChild(badge);
         badge = null;
         if (!on || icon == null) return;
         badge = new Sprite();
         badge.mouseEnabled = badge.mouseChildren = false;
         badge.graphics.lineStyle(2, 0xFFFFFF);
         badge.graphics.beginFill(0xE8251E);
         badge.graphics.drawCircle(0, 0, 9);
         badge.graphics.endFill();
         var t:TextField = label("!", 13, 0xFFFFFF, 0x8A0000, "Arial");
         t.x = -t.width / 2;
         t.y = -t.height / 2;
         badge.addChild(t);
         badge.x = 46;
         badge.y = 6;
         icon.addChild(badge);
      }

      // ---------------------------------------------------------------- the panel

      private static const PX:int = 100, PY:int = 44, PW:int = 760, PH:int = 472;
      /** The list: its box and the rows' place inside it. */
      private static const LX:int = 116, LY:int = 100, LW:int = 262, LH:int = 400, ROW_W:int = 228;
      /** The quest's side. */
      private static const RX:int = 392, RY:int = 62, RW:int = 452, RH:int = 438;

      private var ts:ITaskService;
      private var tabIndex:int;
      private var tabs:Array;
      private var rows:Sprite;
      private var rowsMask:Sprite;
      private var thumb:Sprite;
      private var trackY:Number, trackH:Number;
      private var scroll:Number = 0;
      private var right:Sprite;
      /** Places and areas folded ("p:奥拉星", "a:1"), the quest picked. */
      private var folded:Object = {};
      private var picked:int;

      public function showPanel():void
      {
         close();
         ts = ServiceContainer.getService(ITaskService) as ITaskService;
         panel = new Sprite();
         panel.name = "taskPanel";
         var g:Graphics = panel.graphics;
         g.beginFill(0x000000, 0.35);
         g.drawRect(0, 0, 960, 560);
         g.endFill();
         var m:Matrix = new Matrix();
         m.createGradientBox(PW, PH, Math.PI / 2, PX, PY);
         g.lineStyle(3, 0x0C2E6E);
         g.beginGradientFill(GradientType.LINEAR, [0x3C8FE8, 0x1650B4], [1, 1], [0, 255], m);
         g.drawRoundRect(PX, PY, PW, PH, 30, 30);
         g.endFill();
         g.lineStyle(2, 0x9ED8FF, 0.9);
         g.drawRoundRect(PX + 5, PY + 5, PW - 10, PH - 10, 24, 24);
         g.lineStyle();
         // The list's box and the quest's.
         box(g, LX - 6, LY - 6, LW + 6, LH + 12, 0xF4FAFF, 0xC9E6FB, 0x5FA7E4);
         box(g, RX, RY, RW, RH, 0xE3F2FF, 0xB5DBF7, 0x5FA7E4);
         panel.filters = [new DropShadowFilter(4, 90, 0x000000, 0.45, 12, 12)];
         var title:TextField = label("星辉任务", 22, 0xFFF27A, 0x0C3A86);
         title.x = PX + PW / 2 + 70 - title.width / 2;
         title.y = PY - 12;
         panel.addChild(title);
         panel.addChild(closeButton());
         panel.addEventListener(MouseEvent.MOUSE_DOWN, function(e:MouseEvent):void { e.stopPropagation(); });
         panel.addEventListener(MouseEvent.CLICK, function(e:MouseEvent):void { e.stopPropagation(); });
         tabs = [tabButton("最新探索", 0), tabButton("奥拉历险", 1)];
         for each (var t:Sprite in tabs) panel.addChild(t);
         rows = new Sprite();
         rows.x = LX;
         rows.y = LY;
         panel.addChild(rows);
         rowsMask = new Sprite();
         rowsMask.graphics.beginFill(0);
         rowsMask.graphics.drawRect(LX, LY, ROW_W + 4, LH);
         rowsMask.graphics.endFill();
         panel.addChild(rowsMask);
         rows.mask = rowsMask;
         scrollBar();
         panel.addEventListener(MouseEvent.MOUSE_WHEEL, function(e:MouseEvent):void
         {
            if (e.stageX >= LX && e.stageX <= LX + LW && e.stageY >= LY && e.stageY <= LY + LH) scrollTo(scroll - e.delta * 12);
         });
         right = new Sprite();
         panel.addChild(right);
         LayerManager.getBaseTop().addChild(panel);
         // The quest being done (else one that can start) is picked; 最新探索 when there is one.
         var latest:Array = ts ? QuestBook.latest(ts) : [];
         picked = 0;
         var doing:Array = ts ? ts.getDoingTaskIds() : [];
         for each (var d:int in doing) if (picked == 0 && ts.getTaskStarter(d) != null) picked = d;
         if (picked == 0 && latest.length) picked = int(latest[0][2][0]);
         showTab(latest.length ? 0 : 1);
         if (picked) showTask(picked);
      }

      private function close():void
      {
         if (panel != null && panel.parent) panel.parent.removeChild(panel);
         panel = null;
      }

      private static function box(g:Graphics, x:Number, y:Number, w:Number, h:Number, top:uint, bottom:uint, edge:uint):void
      {
         var m:Matrix = new Matrix();
         m.createGradientBox(w, h, Math.PI / 2, x, y);
         g.lineStyle(2, edge);
         g.beginGradientFill(GradientType.LINEAR, [top, bottom], [1, 1], [0, 255], m);
         g.drawRoundRect(x, y, w, h, 18, 18);
         g.endFill();
         g.lineStyle();
      }

      private function closeButton():Sprite
      {
         var c:Sprite = new Sprite();
         c.name = "taskPanelClose";
         c.buttonMode = true;
         c.graphics.lineStyle(2, 0xFFFFFF);
         c.graphics.beginFill(0xE8601C);
         c.graphics.drawCircle(0, 0, 15);
         c.graphics.endFill();
         c.graphics.lineStyle(3, 0xFFFFFF);
         c.graphics.moveTo(-6, -6); c.graphics.lineTo(6, 6);
         c.graphics.moveTo(6, -6); c.graphics.lineTo(-6, 6);
         c.x = PX + PW - 14;
         c.y = PY + 14;
         c.addEventListener(MouseEvent.CLICK, function(e:MouseEvent):void
         {
            e.stopPropagation();
            close();
         });
         return c;
      }

      private function tabButton(text:String, i:int):Sprite
      {
         var b:Sprite = new Sprite();
         b.name = "taskTab" + i;
         b.buttonMode = true;
         b.mouseChildren = false;
         b.x = LX - 4 + i * 124;
         b.y = PY + 12;
         b.addEventListener(MouseEvent.CLICK, function(e:MouseEvent):void
         {
            e.stopPropagation();
            showTab(i);
         });
         return b;
      }

      private function paintTab(b:Sprite, text:String, on:Boolean, i:int):void
      {
         b.graphics.clear();
         while (b.numChildren) b.removeChildAt(0);
         var m:Matrix = new Matrix();
         m.createGradientBox(120, 40, Math.PI / 2, 0, 0);
         b.graphics.lineStyle(2, on ? 0xFFFFFF : 0x9ED8FF);
         b.graphics.beginGradientFill(GradientType.LINEAR, on ? [0xFFFFFF, 0xCFEAFF] : [0x5AA8F0, 0x2F74CF], [1, 1], [0, 255], m);
         b.graphics.drawRoundRect(0, 0, 120, 40, 14, 14);
         b.graphics.endFill();
         var x:Number = 60;
         if (i == 1)
         {
            // 奥拉历险's round mark.
            b.graphics.lineStyle(2, 0xFFFFFF);
            b.graphics.beginFill(on ? 0x2E7FD8 : 0x1B5FB8);
            b.graphics.drawCircle(18, 20, 12);
            b.graphics.endFill();
            b.graphics.lineStyle(2, 0xFFE070);
            b.graphics.drawEllipse(9, 15, 18, 10);
            x = 70;
         }
         var t:TextField = label(text, 16, on ? 0x1A4E9C : 0xFFFFFF, on ? 0xFFFFFFFF : 0x123E86);
         t.x = x - t.width / 2;
         t.y = 20 - t.height / 2;
         b.addChild(t);
      }

      private function showTab(i:int):void
      {
         tabIndex = i;
         paintTab(tabs[0], "最新探索", i == 0, 0);
         paintTab(tabs[1], "奥拉历险", i == 1, 1);
         // The tab picked over the list's box.
         panel.setChildIndex(tabs[i], panel.numChildren - 1);
         scroll = 0;
         fillList();
      }

      // ---------------------------------------------------------------- the list

      private function fillList():void
      {
         while (rows.numChildren) rows.removeChildAt(0);
         if (ts == null) return;
         var y:Number = 2;
         if (tabIndex == 0)
         {
            var latest:Array = QuestBook.latest(ts);
            if (latest.length == 0)
            {
               var none:TextField = label("现在没有新的任务哦！", 14, 0x1E4F80, 0xFFFFFFFF);
               none.x = ROW_W / 2 - none.width / 2;
               none.y = 40;
               rows.addChild(none);
            }
            for each (var a:Array in latest) y = addArea(a, y);
         }
         else
         {
            for each (var p:Array in QuestBook.places(ts))
            {
               var key:String = "p:" + p[0];
               // A place is folded until opened, but the place of the quest picked.
               if (folded[key] === undefined) folded[key] = !placeHas(p, picked);
               rows.addChild(placeRow(String(p[0]), key, y));
               y += 38;
               if (!folded[key]) for each (var ar:Array in p[1]) y = addArea(ar, y);
            }
         }
         rowsHeight = y + 4;
         scrollTo(scroll);
      }

      private var rowsHeight:Number = 0;

      private static function placeHas(p:Array, id:int):Boolean
      {
         for each (var a:Array in p[1]) if ((a[2] as Array).indexOf(id) >= 0) return true;
         return false;
      }

      private function addArea(a:Array, y:Number):Number
      {
         var key:String = "a:" + a[0] + ":" + tabIndex;
         rows.addChild(areaRow(String(a[1]), key, y));
         y += 32;
         if (folded[key]) return y;
         for each (var id:int in a[2])
         {
            rows.addChild(questRow(id, y));
            y += 32;
         }
         return y;
      }

      private function placeRow(name:String, key:String, y:Number):Sprite
      {
         var r:Sprite = new Sprite();
         r.name = "taskPlace_" + name;
         r.buttonMode = true;
         r.mouseChildren = false;
         r.y = y;
         var m:Matrix = new Matrix();
         m.createGradientBox(ROW_W, 34, Math.PI / 2, 0, 0);
         r.graphics.lineStyle(2, 0x0F3F8C);
         r.graphics.beginGradientFill(GradientType.LINEAR, [0x4FA0F2, 0x1B58BE], [1, 1], [0, 255], m);
         r.graphics.drawRoundRect(0, 0, ROW_W, 34, 12, 12);
         r.graphics.endFill();
         // A round emblem, then the name in yellow, the green fold mark at the right.
         r.graphics.lineStyle(2, 0xFFFFFF);
         r.graphics.beginFill(0xE8432E);
         r.graphics.drawCircle(20, 17, 11);
         r.graphics.endFill();
         r.graphics.lineStyle();
         r.graphics.beginFill(0xFFE36A);
         r.graphics.drawCircle(20, 17, 4);
         r.graphics.endFill();
         var t:TextField = label(name, 16, 0xFFF06A, 0x0B2F70);
         t.x = 40;
         t.y = 17 - t.height / 2;
         r.addChild(t);
         foldMark(r.graphics, ROW_W - 22, 17, Boolean(folded[key]), 0x6FE04A);
         r.addEventListener(MouseEvent.CLICK, function(e:MouseEvent):void
         {
            e.stopPropagation();
            folded[key] = !folded[key];
            fillList();
         });
         return r;
      }

      private function areaRow(name:String, key:String, y:Number):Sprite
      {
         var r:Sprite = new Sprite();
         r.name = "taskArea_" + name;
         r.buttonMode = true;
         r.mouseChildren = false;
         r.y = y;
         var m:Matrix = new Matrix();
         m.createGradientBox(ROW_W - 8, 28, Math.PI / 2, 4, 0);
         r.graphics.lineStyle(1, 0x5D9BD8);
         r.graphics.beginGradientFill(GradientType.LINEAR, [0xF2FAFF, 0xB9DDF8], [1, 1], [0, 255], m);
         r.graphics.drawRoundRect(4, 0, ROW_W - 8, 28, 10, 10);
         r.graphics.endFill();
         r.graphics.lineStyle();
         r.graphics.beginFill(0x7FB8EA);
         r.graphics.drawRoundRect(12, 7, 14, 14, 4, 4);
         r.graphics.endFill();
         var t:TextField = label(name, 14, 0x1A4E9C, 0xFFFFFFFF);
         t.x = (ROW_W - t.width) / 2;
         t.y = 14 - t.height / 2;
         r.addChild(t);
         foldMark(r.graphics, ROW_W - 24, 14, Boolean(folded[key]), 0x3D8FE0);
         r.addEventListener(MouseEvent.CLICK, function(e:MouseEvent):void
         {
            e.stopPropagation();
            folded[key] = !folded[key];
            fillList();
         });
         return r;
      }

      private static function foldMark(g:Graphics, x:Number, y:Number, isFolded:Boolean, color:uint):void
      {
         g.lineStyle(1, 0xFFFFFF);
         g.beginFill(color);
         if (isFolded)
         {
            g.moveTo(x - 4, y - 7); g.lineTo(x + 5, y); g.lineTo(x - 4, y + 7); g.lineTo(x - 4, y - 7);
         }
         else
         {
            g.moveTo(x - 7, y - 4); g.lineTo(x + 7, y - 4); g.lineTo(x, y + 5); g.lineTo(x - 7, y - 4);
         }
         g.endFill();
         g.lineStyle();
      }

      private function questRow(id:int, y:Number):Sprite
      {
         var s:TaskStarter = ts.getTaskStarter(id);
         var st:int = QuestBook.stateOf(ts, id);
         var r:Sprite = new Sprite();
         r.name = "taskQuest_" + id;
         r.buttonMode = true;
         r.mouseChildren = false;
         r.y = y;
         var paint:Function = function(over:Boolean):void
         {
            var g:Graphics = r.graphics;
            g.clear();
            g.lineStyle(1, id == picked ? 0xF0A020 : 0x8FC3EE);
            g.beginFill(id == picked ? 0xFFF1B8 : over ? 0xE6F5FF : 0xCFE8FC);
            g.drawRoundRect(2, 0, ROW_W - 4, 30, 8, 8);
            g.endFill();
            // The quest's mark: 主 for the story, 支 for a side quest.
            g.lineStyle(1, 0xFFFFFF);
            g.beginFill(s && s.line == 2 ? 0x3BAF5A : 0x2F7FD8);
            g.drawCircle(18, 15, 10);
            g.endFill();
            g.lineStyle();
         };
         paint(false);
         var mark:TextField = label(s && s.line == 2 ? "支" : "主", 11, 0xFFFFFF, 0xFFFFFFFF);
         mark.x = 18 - mark.width / 2;
         mark.y = 15 - mark.height / 2;
         r.addChild(mark);
         var t:TextField = label(s ? s.taskName : String(id), 13, st == QuestBook.LOCKED ? 0x6C8199 : 0x173F72, 0xFFFFFFFF, "宋体");
         if (t.width > 140)
         {
            t.autoSize = TextFieldAutoSize.NONE;
            t.width = 140;
         }
         t.x = 34;
         t.y = 15 - t.height / 2;
         r.addChild(t);
         r.addChild(stateMark(st));
         r.addEventListener(MouseEvent.ROLL_OVER, function(e:MouseEvent):void { paint(true); });
         r.addEventListener(MouseEvent.ROLL_OUT, function(e:MouseEvent):void { paint(false); });
         r.addEventListener(MouseEvent.CLICK, function(e:MouseEvent):void
         {
            e.stopPropagation();
            picked = id;
            fillList();
            showTask(id);
         });
         return r;
      }

      /** new, a lock, 进行中 or 已完成 at the row's right. */
      private static function stateMark(st:int):Sprite
      {
         var m:Sprite = new Sprite();
         m.x = ROW_W - 44;
         var g:Graphics = m.graphics;
         if (st == QuestBook.LOCKED)
         {
            g.lineStyle(3, 0xC98A12);
            g.drawRoundRect(14, 4, 12, 14, 10, 10);
            g.lineStyle(1, 0xA86A00);
            g.beginFill(0xFFC52E);
            g.drawRoundRect(10, 11, 20, 15, 4, 4);
            g.endFill();
            g.beginFill(0x8A5200);
            g.drawCircle(20, 18, 2);
            g.endFill();
            return m;
         }
         var text:String = st == QuestBook.NEW ? "new" : st == QuestBook.DOING ? "进行中" : "已完成";
         var color:uint = st == QuestBook.NEW ? 0xFF4A1C : st == QuestBook.DOING ? 0x1E9A2E : 0x6C8199;
         var t:TextField = label(text, st == QuestBook.NEW ? 15 : 11, color, st == QuestBook.NEW ? 0xFFF2A0 : 0xFFFFFFFF, st == QuestBook.NEW ? "Arial" : "宋体");
         if (st == QuestBook.NEW)
         {
            var f:TextFormat = t.getTextFormat();
            f.italic = true;
            t.setTextFormat(f);
         }
         t.x = 20 - t.width / 2;
         t.y = 15 - t.height / 2;
         m.addChild(t);
         return m;
      }

      // ---------------------------------------------------------------- the scroll bar

      private function scrollBar():void
      {
         var x:Number = LX + ROW_W + 10;
         var bar:Sprite = new Sprite();
         var g:Graphics = bar.graphics;
         trackY = LY + 20;
         trackH = LH - 40;
         g.beginFill(0xBFDDF6);
         g.drawRoundRect(x, trackY, 14, trackH, 8, 8);
         g.endFill();
         panel.addChild(bar);
         panel.addChild(arrow(x, LY, -1));
         panel.addChild(arrow(x, LY + LH - 16, 1));
         thumb = new Sprite();
         thumb.buttonMode = true;
         thumb.x = x;
         panel.addChild(thumb);
         thumb.addEventListener(MouseEvent.MOUSE_DOWN, function(e:MouseEvent):void
         {
            e.stopPropagation();
            var from:Number = e.stageY, was:Number = scroll;
            var move:Function = function(ev:MouseEvent):void
            {
               var free:Number = Math.max(1, trackH - thumb.height);
               scrollTo(was + (ev.stageY - from) / free * Math.max(0, rowsHeight - LH));
            };
            var up:Function = function(ev:MouseEvent):void
            {
               panel.stage.removeEventListener(MouseEvent.MOUSE_MOVE, move);
               panel.stage.removeEventListener(MouseEvent.MOUSE_UP, up);
            };
            if (panel.stage != null)
            {
               panel.stage.addEventListener(MouseEvent.MOUSE_MOVE, move);
               panel.stage.addEventListener(MouseEvent.MOUSE_UP, up);
            }
         });
      }

      private function arrow(x:Number, y:Number, dir:int):Sprite
      {
         var a:Sprite = new Sprite();
         a.buttonMode = true;
         var g:Graphics = a.graphics;
         var m:Matrix = new Matrix();
         m.createGradientBox(14, 16, Math.PI / 2, x, y);
         g.lineStyle(1, 0x3D7FC8);
         g.beginGradientFill(GradientType.LINEAR, [0x8FD0FF, 0x3A8FE0], [1, 1], [0, 255], m);
         g.drawRoundRect(x, y, 14, 16, 6, 6);
         g.endFill();
         g.lineStyle();
         g.beginFill(0xFFF27A);
         if (dir < 0)
         {
            g.moveTo(x + 3, y + 11); g.lineTo(x + 11, y + 11); g.lineTo(x + 7, y + 5); g.lineTo(x + 3, y + 11);
         }
         else
         {
            g.moveTo(x + 3, y + 5); g.lineTo(x + 11, y + 5); g.lineTo(x + 7, y + 11); g.lineTo(x + 3, y + 5);
         }
         g.endFill();
         a.addEventListener(MouseEvent.CLICK, function(e:MouseEvent):void
         {
            e.stopPropagation();
            scrollTo(scroll + dir * 64);
         });
         return a;
      }

      private function scrollTo(v:Number):void
      {
         var max:Number = Math.max(0, rowsHeight - LH);
         scroll = Math.max(0, Math.min(max, v));
         rows.y = LY - scroll;
         var h:Number = max > 0 ? Math.max(30, trackH * LH / rowsHeight) : trackH;
         var g:Graphics = thumb.graphics;
         g.clear();
         var m:Matrix = new Matrix();
         m.createGradientBox(14, h, 0, 0, 0);
         g.lineStyle(1, 0x2E6FB8);
         g.beginGradientFill(GradientType.LINEAR, [0x6FBEFF, 0x2F82DA], [1, 1], [0, 255], m);
         g.drawRoundRect(0, 0, 14, h, 8, 8);
         g.endFill();
         g.lineStyle(1, 0xFFFFFF, 0.8);
         for (var i:int = -1; i <= 1; i++)
         {
            g.moveTo(4, h / 2 + i * 4);
            g.lineTo(10, h / 2 + i * 4);
         }
         thumb.y = trackY + (max > 0 ? (trackH - h) * scroll / max : 0);
         thumb.visible = max > 0;
      }

      // ---------------------------------------------------------------- the quest

      /**
       * Task<id> (the quest) above Task<step> (what to do now, while it is being done), from
       * taskpanel/tp<id>, where they fit on the right; below them 现在GO就去 and the 任务奖励. A
       * picture with its own 前往 (btnGoAndLock, as the later TaskDecPanel finds it: frame 1 its
       * btnGo) takes the player there itself.
       */
      private function showTask(id:int):void
      {
         while (right.numChildren) right.removeChildAt(0);
         if (ts == null) return;
         var ask:int = ++shown;
         var st:int = QuestBook.stateOf(ts, id);
         var res:Object = panelRes(id);
         var url:String = res && res.fn ? String(res.fn) : "taskpanel/tp" + id;
         var cls:String = res && res.cn ? String(res.cn) : "mmo.taskpanel.Task" + id;
         var stepId:int = st == QuestBook.DOING ? ts.getTaskDoingStep(id) : -1;
         var stepRes:Object = stepId > 0 ? panelRes(stepId) : null;
         var stepCls:String = stepRes && stepRes.cn ? String(stepRes.cn) : "mmo.taskpanel.Task" + stepId;
         // GO for a quest being done too: to the scene of its current step (else of the quest).
         var where:String = "";
         if (st == QuestBook.NEW) where = sceneOf(id);
         else if (st == QuestBook.DOING)
         {
            try { where = ts.getTaskSceneByTaskId(stepId) || ts.getTaskSceneByTaskId(id); } catch (e:Error) {}
            if (!where) where = sceneOf(id);
         }
         var s:TaskStarter = ts.getTaskStarter(id);
         var name:TextField = label(s ? s.taskName : String(id), 18, 0xFFF27A, 0x0C3A86);
         name.x = RX + RW / 2 - name.width / 2;
         name.y = RY + 8;
         right.addChild(name);
         var under:Sprite = bottom(id, st, where, s);
         right.addChild(under);
         var loading:TextField = label("正在加载……", 14, 0x1E4F80, 0xFFFFFFFF);
         loading.x = RX + RW / 2 - loading.width / 2;
         loading.y = RY + 160;
         right.addChild(loading);
         ResScheduler.getResource(url, function(o:*):void
         {
            if (panel == null || ask != shown) return;
            if (loading.parent) loading.parent.removeChild(loading);
            var pics:Array = [];
            var top:DisplayObject = make(cls);
            if (top != null) pics.push(top);
            var step:DisplayObject = stepId > 0 ? make(stepCls) : null;
            if (step != null) pics.push(step);
            var W:Number = RW - 16, H:Number = 318, X:Number = RX + 8, Y:Number = RY + 36;
            var maxW:Number = 1, sumH:Number = 0;
            var boxes:Array = [];
            for each (var d:DisplayObject in pics)
            {
               var b:Rectangle = seen(d);
               boxes.push(b);
               maxW = Math.max(maxW, b.width);
               sumH += b.height;
            }
            // The pictures (measured by what they show: some carry hidden parts far wider than the art,
            // which made 伏天之城's small) fill the room whole, enlarged when small, or made smaller down to
            // three quarters of their size; larger ones stay at their own size, narrowed only to the width
            // (their words stay readable), and scroll (the wheel, or the bar on the right).
            var gaps:Number = 6 * (pics.length - 1);
            var fit:Number = Math.min(W / maxW, (H - gaps) / Math.max(1, sumH));
            var k:Number = fit >= 0.75 ? Math.min(fit, 1.6) : Math.min(1, W / maxW);
            var tall:Boolean = sumH * k + gaps > H + 0.5;
            if (tall) k = Math.min(1, (W - 14) / maxW);
            var pane:Sprite = new Sprite();
            var y:Number = tall ? 0 : Math.max(0, (H - sumH * k - gaps) / 2);
            for (var pi:int = 0; pi < pics.length; pi++)
            {
               d = pics[pi];
               b = boxes[pi];
               d.scaleX = d.scaleY = k;
               d.x = ((tall ? W - 14 : W) - b.width * k) / 2 - b.left * k;
               d.y = y - b.top * k;
               y += b.height * k + 6;
               pane.addChild(d);
            }
            pane.x = X;
            pane.y = Y;
            right.addChildAt(pane, 0);
            if (tall) scrollPictures(pane, X, Y, W, H, y - 6);
            // A picture's own 前往 takes the player there; the drawn GO is then not needed.
            var own:MovieClip = null;
            for each (d in pics) if (own == null) own = findGo(d);
            if (own != null && where)
            {
               own.gotoAndStop(1);
               own.buttonMode = true;
               own.addEventListener(MouseEvent.CLICK, function(e:MouseEvent):void { e.stopPropagation(); go(id, where); });
            }
            else if (own != null) own.visible = false;
            else if (where) right.addChild(goButton(id, where));
            // The pictures of the later quests (星辉之城 on) show their 任务奖励 themselves.
            if (rewardRow != null && (id >= 3412 || (top != null && findNamed(top, "mcBigBonus") != null)))
            {
               rewardRow.visible = false;
            }
            if (pics.length == 0)
            {
               var none:TextField = label("这个任务的介绍还在修复中哦！", 14, 0x1E4F80, 0xFFFFFFFF);
               none.x = RX + RW / 2 - none.width / 2;
               none.y = RY + 160;
               right.addChild(none);
            }
         }, cls, function(e:* = null):void
         {
            // No picture of it is left (the 2013 引导's and 挑战玄武's): its words, and GO.
            if (panel == null || ask != shown) return;
            if (loading.parent) loading.parent.removeChild(loading);
            var lost:TextField = label("这个任务的介绍还在修复中哦！", 14, 0x1E4F80, 0xFFFFFFFF);
            lost.x = RX + RW / 2 - lost.width / 2;
            lost.y = RY + 160;
            right.addChild(lost);
            if (where) right.addChild(goButton(id, where));
         });
      }

      /**
       * The quest's pictures taller than their room: shown through a window (x, y, w, h), moved by the
       * wheel over them or by the thumb of a slim bar at the window's right.
       */
      /**
       * Where a picture shows something: its bounds less the empty edges (pictures carry hidden or
       * transparent parts, a 前往 for another state, a frame wider than the art), else its bounds.
       */
      private static function seen(d:DisplayObject):Rectangle
      {
         var b:Rectangle = d.getBounds(d);
         if (b.width < 1 || b.height < 1 || b.width > 2000 || b.height > 2000) return b;
         try
         {
            var bd:BitmapData = new BitmapData(Math.ceil(b.width), Math.ceil(b.height), true, 0);
            bd.draw(d, new Matrix(1, 0, 0, 1, -b.x, -b.y));
            var r:Rectangle = bd.getColorBoundsRect(0xFF000000, 0, false);
            bd.dispose();
            if (r.width >= 8 && r.height >= 8) return new Rectangle(b.x + r.x, b.y + r.y, r.width, r.height);
         }
         catch (e:Error) {}
         return b;
      }

      private function scrollPictures(pane:Sprite, x:Number, y:Number, w:Number, h:Number, contentH:Number):void
      {
         var win:Shape = new Shape();
         win.graphics.beginFill(0);
         win.graphics.drawRect(x, y, w, h);
         win.graphics.endFill();
         right.addChild(win);
         pane.mask = win;
         var track:Shape = new Shape();
         track.graphics.beginFill(0xBFDDF6);
         track.graphics.drawRoundRect(x + w - 8, y, 8, h, 6, 6);
         track.graphics.endFill();
         right.addChild(track);
         var bar:Sprite = new Sprite();
         var barH:Number = Math.max(30, h * h / contentH);
         var bm:Matrix = new Matrix();
         bm.createGradientBox(8, barH, 0, 0, 0);
         bar.graphics.lineStyle(1, 0x2E6FB8);
         bar.graphics.beginGradientFill(GradientType.LINEAR, [0x6FBEFF, 0x2F82DA], [1, 1], [0, 255], bm);
         bar.graphics.drawRoundRect(0, 0, 8, barH, 6, 6);
         bar.graphics.endFill();
         bar.x = x + w - 8;
         bar.buttonMode = true;
         right.addChild(bar);
         var max:Number = contentH - h;
         var at:Number = 0;
         var place:Function = function(v:Number):void
         {
            at = Math.max(0, Math.min(max, v));
            pane.y = y - at;
            bar.y = y + (h - barH) * at / max;
         };
         place(0);
         pane.addEventListener(MouseEvent.MOUSE_WHEEL, function(e:MouseEvent):void { place(at - e.delta * 12); });
         bar.addEventListener(MouseEvent.MOUSE_DOWN, function(e:MouseEvent):void
         {
            e.stopPropagation();
            var from:Number = e.stageY, was:Number = at;
            var move:Function = function(ev:MouseEvent):void { place(was + (ev.stageY - from) / Math.max(1, h - barH) * max); };
            var up:Function = function(ev:MouseEvent):void
            {
               bar.stage.removeEventListener(MouseEvent.MOUSE_MOVE, move);
               bar.stage.removeEventListener(MouseEvent.MOUSE_UP, up);
            };
            if (bar.stage != null)
            {
               bar.stage.addEventListener(MouseEvent.MOUSE_MOVE, move);
               bar.stage.addEventListener(MouseEvent.MOUSE_UP, up);
            }
         });
      }

      /** 现在GO就去 (or why not), and the 任务奖励, below the pictures. */
      private function bottom(id:int, st:int, where:String, s:TaskStarter):Sprite
      {
         var out:Sprite = new Sprite();
         rewardRow = null;
         if (!where)
         {
            var words:String = st == QuestBook.DONE ? "这个任务已经完成啦！" : st == QuestBook.LOCKED ? lockWords(s) : "";
            var w:TextField = label(words, 14, st == QuestBook.DONE ? 0x1E9A2E : 0xB05A00, 0xFFFFFFFF);
            w.x = RX + RW / 2 - w.width / 2;
            w.y = RY + 368 - w.height / 2;
            out.addChild(w);
         }
         var r:Array = QuestBook.reward(id, s ? s.line : 1);
         if (r != null)
         {
            rewardRow = new Sprite();
            out.addChild(rewardRow);
            out = rewardRow;
            var g:Graphics = out.graphics;
            var y:Number = RY + RH - 34;
            g.lineStyle(1, 0x5FA7E4);
            g.beginFill(0xFFFFFF, 0.8);
            g.drawRoundRect(RX + 10, y, RW - 20, 26, 12, 12);
            g.endFill();
            g.lineStyle();
            var t:TextField = label("任务奖励", 14, 0xFFF27A, 0x0C3A86);
            t.x = RX + 34;
            t.y = y + 13 - t.height / 2;
            out.addChild(t);
            star(g, RX + 22, y + 13, 7, 0xFFC21E);
            var x:Number = RX + 120;
            if (r[0] > 0 || r.length < 5) x = rewardItem(out, x, y, 0xFFC21E, "经验", r[0]);
            if (r[3] > 0) x = rewardItem(out, x, y, 0xF08A1E, "晶豆", r[3]);
            else if (r[1] > 0) x = rewardItem(out, x, y, 0xF2C230, "晶币", r[1]);
            if (r[2] > 0) x = rewardItem(out, x, y, 0xE8402A, "流星碎片", r[2]);
            if (r.length > 4) x = rewardItem(out, x, y, 0x3FA0E8, String(r[4]), 1);
            return out.parent as Sprite;
         }
         return out;
      }

      /** The 任务奖励 row of the quest shown. */
      private var rewardRow:Sprite;

      private static function findNamed(d:DisplayObject, name:String, depth:int = 0):DisplayObject
      {
         if (d.name == name) return d;
         var c:DisplayObjectContainer = d as DisplayObjectContainer;
         if (c == null || depth > 3) return null;
         for (var i:int = 0; i < c.numChildren; i++)
         {
            var f:DisplayObject = findNamed(c.getChildAt(i), name, depth + 1);
            if (f != null) return f;
         }
         return null;
      }

      private static function lockWords(s:TaskStarter):String
      {
         var pre:Array = s && s.preTask ? s.preTask : [];
         var ts:ITaskService = ServiceContainer.getService(ITaskService) as ITaskService;
         for each (var p:* in pre)
         {
            var ps:TaskStarter = ts ? ts.getTaskStarter(int(p)) : null;
            if (ps != null && !ts.isUserTaskFinish(int(p))) return "先完成“" + ps.taskName + "”才能接这个任务哦！";
         }
         return "现在还不能接这个任务哦！";
      }

      private static function rewardItem(out:Sprite, x:Number, y:Number, color:uint, what:String, n:int):Number
      {
         var g:Graphics = out.graphics;
         g.lineStyle(1, 0xFFFFFF);
         g.beginFill(color);
         g.drawCircle(x + 8, y + 13, 7);
         g.endFill();
         g.lineStyle();
         var t:TextField = label(what + " " + n, 12, 0x173F72, 0xFFFFFFFF, "宋体");
         t.x = x + 18;
         t.y = y + 13 - t.height / 2;
         out.addChild(t);
         return t.x + t.width + 14;
      }

      private static function star(g:Graphics, cx:Number, cy:Number, r:Number, color:uint):void
      {
         g.lineStyle(1, 0xFFFFFF);
         g.beginFill(color);
         for (var i:int = 0; i <= 10; i++)
         {
            var a:Number = -Math.PI / 2 + i * Math.PI / 5;
            var rr:Number = i % 2 == 0 ? r : r * 0.45;
            if (i == 0) g.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
            else g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
         }
         g.endFill();
         g.lineStyle();
      }

      private static function panelRes(id:int):Object
      {
         try
         {
            var r:Object = getDefinitionByName("mmo.taskdefines.TaskDefines").panelRes;
            return r ? r[id] : null;
         }
         catch (e:Error) {}
         return null;
      }

      /** Where a task begins: its panel's scene. */
      /** Where GO takes the player for a quest: its panel's scene, else the room whose script starts it. */
      private static function sceneOf(id:int):String
      {
         var r:Object = panelRes(id);
         if (r && r.sc) return String(r.sc);
         try
         {
            var exts:Object = getDefinitionByName("mmo.taskdefines.TaskData").sceneExts;
            var names:Array = [];
            for (var sc:String in exts) names.push(sc);
            names.sort();
            for each (sc in names)
               for each (var e:Object in exts[sc]) if (e.starterIds && (e.starterIds as Array).indexOf(id) >= 0) return sc;
         }
         catch (err:Error) {}
         return "";
      }

      private static function make(cls:String):DisplayObject
      {
         if (!ApplicationDomain.currentDomain.hasDefinition(cls)) return null;
         try { return new (getDefinitionByName(cls) as Class)() as DisplayObject; } catch (e:Error) {}
         return null;
      }

      /** A picture's own 前往 (btnGoAndLock), among its children or theirs. */
      private static function findGo(d:DisplayObject, depth:int = 0):MovieClip
      {
         if (d.name == "btnGoAndLock" && d is MovieClip) return MovieClip(d);
         var c:DisplayObjectContainer = d as DisplayObjectContainer;
         if (c == null || depth > 2) return null;
         for (var i:int = 0; i < c.numChildren; i++)
         {
            var f:MovieClip = findGo(c.getChildAt(i), depth + 1);
            if (f != null) return f;
         }
         return null;
      }

      /** To the scene the task begins in (or goes on in), telling it which task brought the player (taskIdFromTP). */
      private function go(id:int, scene:String):void
      {
         close();
         var ext:SceneExtInfo = new SceneExtInfo();
         ext.taskIdFromTP = id;
         SceneManager.getInstance().loadScene(scene, "default", true, false, "ld", ext);
      }

      /** 现在GO就去. */
      private function goButton(id:int, scene:String):Sprite
      {
         var b:Sprite = new Sprite();
         b.name = "taskGo";
         b.buttonMode = true;
         b.mouseChildren = false;
         var W:int = 176, H:int = 42;
         var m:Matrix = new Matrix();
         m.createGradientBox(W, H, Math.PI / 2, 0, 0);
         b.graphics.lineStyle(3, 0xFFFFFF);
         b.graphics.beginGradientFill(GradientType.LINEAR, [0xFFB23C, 0xE8601C], [1, 1], [0, 255], m);
         b.graphics.drawRoundRect(0, 0, W, H, 22, 22);
         b.graphics.endFill();
         b.graphics.lineStyle(2, 0xFFFFFF);
         b.graphics.beginFill(0xFFE24A);
         b.graphics.drawCircle(W / 2, H / 2, 17);
         b.graphics.endFill();
         var l:TextField = label("现在", 17, 0xFFFFFF, 0x9A3A00);
         l.x = W / 2 - 22 - l.width;
         l.y = H / 2 - l.height / 2;
         b.addChild(l);
         var goText:TextField = label("GO", 17, 0xE8401C, 0xFFFFFF, "Arial");
         goText.x = W / 2 - goText.width / 2;
         goText.y = H / 2 - goText.height / 2;
         b.addChild(goText);
         var r:TextField = label("就去", 17, 0xFFFFFF, 0x9A3A00);
         r.x = W / 2 + 22;
         r.y = H / 2 - r.height / 2;
         b.addChild(r);
         b.x = RX + (RW - W) / 2;
         b.y = RY + 348;
         b.addEventListener(MouseEvent.CLICK, function(e:MouseEvent):void
         {
            e.stopPropagation();
            go(id, scene);
         });
         return b;
      }

      private static function label(text:String, size:int, color:uint, edge:uint, font:String = "黑体"):TextField
      {
         var t:TextField = new TextField();
         t.defaultTextFormat = new TextFormat(font, size, color, true);
         t.autoSize = TextFieldAutoSize.LEFT;
         t.selectable = false;
         t.mouseEnabled = false;
         t.text = text;
         if (edge != 0xFFFFFFFF) t.filters = [new GlowFilter(edge, 1, 3, 3, 10)];
         return t;
      }
   }
}
