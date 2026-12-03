package mmo.occupation.newOccupation.panel
{
   import flash.display.DisplayObject;
   import flash.display.MovieClip;
   import flash.display.Shape;
   import flash.display.SimpleButton;
   import flash.display.Sprite;
   import flash.events.MouseEvent;
   import flash.filters.GlowFilter;
   import flash.text.TextField;
   import flash.text.TextFormat;
   import flash.text.TextFormatAlign;
   import mmo.common.AlignType;
   import mmo.common.ProgressFullSprite;
   import mmo.common.utils.panel.PanelEffect;
   import mmo.common.utils.panel.modaldialog.ModalDialogManager;
   import mmo.interfaces.IDispose;
   import mmo.interfaces.IShowPanel;
   import mmo.interfaces.gameking.IShowGameRankPanel;
   import mmo.occupation.newOccupation.ITaskPanel;
   import mmo.occupation.newOccupation.panel.zoo.McZoo;
   import mmo.revival.RUI;

   /**
    * REBUILT occupation/taskpanel0: the 动物协会's panel. The surviving file (of 2018) shows only its 养动物得晶豆
    * (mcZoo), but keeps the 悬赏榜 (McTask) and the 等级成长 (McLevel) of the panel the tutorial film of 加入动物协会
    * (taskext/task1909) shows: three tabs, 悬赏任务, 职业成长 and 爱心动物园. This is that panel again, on the 2018
    * art and code, with the tabs drawn (their art is lost) where the film has them. The film's panel opens on the
    * 悬赏榜. The 2018 frame's title 养动物得晶豆 shows with its tab only; its 晶豆翻倍 badge (February 2018) never.
    */
   public class TaskPanel0 extends MovieClip implements IShowPanel, IShowGameRankPanel, IDispose
   {
      private static const NAMES:Array = ["悬赏任务", "职业成长", "爱心动物园"];

      public var btnClose:SimpleButton;

      public var mcZoo:McZoo;

      public var mcwinterhoildaybonusdouble:MovieClip;

      private var mcTask:McTask;

      private var mcLevel:McLevel;

      private var title:DisplayObject;

      private var container:Array;

      private var tabs:Array = [];

      private var currTab:int = 0;

      public function TaskPanel0()
      {
         super();
         SimpleButton(this.btnClose).addEventListener(MouseEvent.CLICK, this.closePanel);
         this.mcwinterhoildaybonusdouble.visible = false;
         // The frame's 养动物得晶豆 title: the shape placed just below the badge.
         var i:int = getChildIndex(this.mcwinterhoildaybonusdouble) - 1;
         if (i >= 0 && getChildAt(i) != this.mcZoo) this.title = getChildAt(i);
         this.mcTask = new McTask();
         this.mcTask.x = 113;
         this.mcTask.y = 93;
         this.mcLevel = new McLevel();
         this.mcLevel.x = 112;
         this.mcLevel.y = 64;
         var at:int = getChildIndex(this.mcZoo);
         addChildAt(this.mcLevel, at);
         addChildAt(this.mcTask, at);
         this.container = [this.mcTask, this.mcLevel, this.mcZoo];
         this.mcTask.addEventListener(McTask.BONUS_COUNT_CHANGE, this.onBonus);
         this.mcLevel.addEventListener(McLevel.BONUS_COUNT_CHANGE, this.onBonus);
         for (var t:int = 0; t < NAMES.length; t++)
         {
            var tab:Sprite = this.drawTab(NAMES[t]);
            tab.name = "mcTab" + t;
            tab.x = 852;
            tab.y = 168 + t * 82;
            tab.buttonMode = true;
            tab.mouseChildren = false;
            tab.addEventListener(MouseEvent.CLICK, this.onTab);
            addChild(tab);
            this.tabs.push(tab);
         }
         setChildIndex(this.btnClose, numChildren - 1);
      }

      /** A tab as the film's: a rounded card, the name in two lines, a mark when a 奖励 waits. */
      private function drawTab(label:String):Sprite
      {
         var s:Sprite = new Sprite();
         var bg:Shape = new Shape();
         bg.name = "bg";
         s.addChild(bg);
         var t:TextField = RUI.text(16, 0x1F5FA8, true, 88);
         t.text = label.substr(0, 2) + "\n" + label.substr(2);
         var f:TextFormat = t.getTextFormat();
         f.align = TextFormatAlign.CENTER;
         t.setTextFormat(f);
         t.x = 0;
         t.y = 12;
         t.filters = [new GlowFilter(0xFFFFFF, 1, 3, 3, 6)];
         s.addChild(t);
         var dot:Shape = new Shape();
         dot.name = "dot";
         dot.graphics.lineStyle(2, 0xFFFFFF);
         dot.graphics.beginFill(0xE8341C);
         dot.graphics.drawCircle(80, 8, 7);
         dot.graphics.endFill();
         dot.visible = false;
         s.addChild(dot);
         this.paintTab(s, false);
         return s;
      }

      private function paintTab(s:Sprite, selected:Boolean):void
      {
         var g:Shape = Shape(s.getChildByName("bg"));
         g.graphics.clear();
         g.graphics.lineStyle(3, 0x9A5A12);
         g.graphics.beginFill(selected ? 0xFFF4C2 : 0xF2B732);
         g.graphics.drawRoundRect(0, 0, 88, 72, 22, 22);
         g.graphics.endFill();
         g.graphics.lineStyle();
         g.graphics.beginFill(0xFFFFFF, selected ? 0.5 : 0.25);
         g.graphics.drawRoundRect(5, 4, 78, 24, 16, 16);
         g.graphics.endFill();
         s.x = selected ? 846 : 852;
      }

      private function setTabStates():void
      {
         for (var t:int = 0; t < this.tabs.length; t++)
         {
            var s:Sprite = this.tabs[t];
            this.paintTab(s, t == this.currTab);
            s.getChildByName("dot").visible = t != this.currTab && t < 2 && ITaskPanel(this.container[t]).getBonus();
         }
      }

      private function onBonus(e:*):void
      {
         this.setTabStates();
      }

      private function onTab(e:MouseEvent):void
      {
         var t:int = int(String(e.currentTarget.name).substring(5));
         if (t == this.currTab) return;
         this.show(t);
      }

      private function show(t:int):void
      {
         this.currTab = t;
         for (var i:int = 0; i < this.container.length; i++) MovieClip(this.container[i]).visible = false;
         if (this.title != null) this.title.visible = t == 2;
         this.setTabStates();
         ProgressFullSprite.show();
         ITaskPanel(this.container[t]).setData();
      }

      public function showPanel():void
      {
         this.show(this.currTab);
         ModalDialogManager.getInstance().addModalDialog(this, AlignType.NONE, PanelEffect.NONE, true, 0, 0, false);
      }

      private function closePanel(param1:MouseEvent):void
      {
         ModalDialogManager.getInstance().removeModalDialog(this);
      }

      public function dispose():void
      {
      }

      public function showGameRankPanelById(param1:String):void
      {
         this.showPanel();
      }
   }
}
