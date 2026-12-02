package mmo.task1335
{
   import flash.display.DisplayObject;
   import flash.display.MovieClip;
   import flash.display.SimpleButton;
   import flash.display.Sprite;
   import flash.events.MouseEvent;
   import flash.ui.Mouse;
   import mmo.common.AlignType;
   import mmo.common.utils.panel.PanelEffect;
   import mmo.common.utils.panel.modaldialog.ModalDialogManager;
   import mmo.interfaces.task.TaskEvent;
   import mmo.interfaces.task.TaskEventDispatcher;
   
   public class PostCard extends MovieClip
   {
      
      private var introductionPanel:MovieClip;
      
      private var MC_secondFram:MovieClip;
      
      public var secondFrame:MovieClip;
      
      private var MC_green:MovieClip;
      
      public var firstFrame:MovieClip;
      
      private var MC_clothes:MovieClip;
      
      private var MC_flower:MovieClip;
      
      private var MC_firstFrame:MovieClip;
      
      private var btnReady:SimpleButton;
      
      private var MC_red:MovieClip;
      
      private var MC_skirt:MovieClip;
      
      private var MC_pen:MovieClip;
      
      private var currentColor:int;
      
      private var MC_blue:MovieClip;
      
      private var MC_shoes:MovieClip;
      
      public function PostCard()
      {
         addFrameScript(0,this.frame1,1,this.frame2);
         super();
         this.initVals();
         this.initFuns();
      }
      
      private function onClickReady(param1:MouseEvent) : void
      {
         var evt:MouseEvent = param1;
         this.mouseShowAndStopDrag(this.MC_pen);
         this.dispose();
         this.addFrameScript(2 - 1,function():void
         {
            MC_secondFram = MovieClip(getChildByName("secondFrame"));
            MC_secondFram.addFrameScript(MC_secondFram.totalFrames - 1,function():void
            {
               removePanel();
               TaskEventDispatcher.instance.dispatchEvent(new TaskEvent(TaskEvent.ON_TASK_ACTION,{"action":"Alter_succeed"}));
            });
            MC_secondFram.gotoAndPlay(1);
         });
         this.gotoAndStop(2);
      }
      
      private function initFuns() : void
      {
         this.MC_blue.addEventListener(MouseEvent.CLICK,this.onClickColor);
         this.MC_green.addEventListener(MouseEvent.CLICK,this.onClickColor);
         this.MC_red.addEventListener(MouseEvent.CLICK,this.onClickColor);
         this.MC_clothes.addEventListener(MouseEvent.CLICK,this.onClickDress);
         this.MC_shoes.addEventListener(MouseEvent.CLICK,this.onClickDress);
         this.MC_flower.addEventListener(MouseEvent.CLICK,this.onClickDress);
         this.MC_skirt.addEventListener(MouseEvent.CLICK,this.onClickDress);
         this.btnReady.addEventListener(MouseEvent.CLICK,this.onClickReady);
      }
      
      private function onClickDress(param1:MouseEvent) : void
      {
         var _loc2_:MovieClip = MovieClip(param1.currentTarget);
         this.setClothesColor(_loc2_);
      }
      
      private function onClickColor(param1:MouseEvent) : void
      {
         var _loc2_:MovieClip = MovieClip(param1.currentTarget);
         switch(_loc2_.name)
         {
            case "blue":
               this.setPenColor(ColorType.BLUE_COLOR);
               break;
            case "green":
               this.setPenColor(ColorType.GREEN_COLOR);
               break;
            case "red":
               this.setPenColor(ColorType.RED_COLOR);
         }
      }
      
      private function showIntroductionPanel() : void
      {
         this.introductionPanel = MovieClip(new GameIntroduction());
         ModalDialogManager.getInstance().addModalDialog(this.introductionPanel,AlignType.MIDDLE_CENTER,PanelEffect.NONE,false,0,0);
         this.introductionPanel.addEventListener(MouseEvent.CLICK,this.onClickClosePanel);
      }
      
      private function onClickClose(param1:MouseEvent) : void
      {
         this.dispose();
         this.removePanel();
         TaskEventDispatcher.instance.dispatchEvent(new TaskEvent(TaskEvent.ON_TASK_ACTION,{"action":"Alter_fail"}));
      }
      
      private function setPenColor(param1:int) : void
      {
         this.currentColor = param1;
         switch(param1)
         {
            case ColorType.NONE_COLOR:
               this.MC_pen.gotoAndStop(1);
               break;
            case ColorType.BLUE_COLOR:
               this.MC_pen.gotoAndStop(2);
               break;
            case ColorType.GREEN_COLOR:
               this.MC_pen.gotoAndStop(3);
               break;
            case ColorType.RED_COLOR:
               this.MC_pen.gotoAndStop(4);
         }
      }
      
      private function replaceMouseAndStartDrag(param1:Sprite) : void
      {
         Mouse.hide();
         param1.mouseEnabled = false;
         param1.mouseChildren = false;
         param1.startDrag(true);
      }
      
      private function initVals() : void
      {
         this.currentColor = ColorType.NONE_COLOR;
         this.MC_firstFrame = MovieClip(this.firstFrame);
         this.MC_pen = this.MC_firstFrame.getChildByName("pen") as MovieClip;
         this.MC_clothes = this.MC_firstFrame.getChildByName("clothes") as MovieClip;
         this.MC_shoes = this.MC_firstFrame.getChildByName("shoes") as MovieClip;
         this.MC_flower = this.MC_firstFrame.getChildByName("flower") as MovieClip;
         this.MC_skirt = this.MC_firstFrame.getChildByName("skirt") as MovieClip;
         this.MC_blue = this.MC_firstFrame.getChildByName("blue") as MovieClip;
         this.MC_green = this.MC_firstFrame.getChildByName("green") as MovieClip;
         this.MC_red = this.MC_firstFrame.getChildByName("red") as MovieClip;
         this.btnReady = this.MC_firstFrame.getChildByName("btn_ready") as SimpleButton;
      }
      
      internal function frame2() : *
      {
         stop();
      }
      
      private function mouseShowAndStopDrag(param1:Sprite) : void
      {
         Mouse.show();
         param1.stopDrag();
         param1.mouseEnabled = true;
      }
      
      private function dispose() : void
      {
         this.MC_blue.removeEventListener(MouseEvent.CLICK,this.onClickColor);
         this.MC_green.removeEventListener(MouseEvent.CLICK,this.onClickColor);
         this.MC_red.removeEventListener(MouseEvent.CLICK,this.onClickColor);
         this.MC_pen.removeEventListener(MouseEvent.CLICK,this.onClickDress);
         this.MC_clothes.removeEventListener(MouseEvent.CLICK,this.onClickDress);
         this.MC_shoes.removeEventListener(MouseEvent.CLICK,this.onClickDress);
         this.MC_flower.removeEventListener(MouseEvent.CLICK,this.onClickDress);
         this.MC_skirt.removeEventListener(MouseEvent.CLICK,this.onClickDress);
         this.btnReady.removeEventListener(MouseEvent.CLICK,this.onClickReady);
      }
      
      public function removePanel() : void
      {
         ModalDialogManager.getInstance().removeModalDialog(this);
      }
      
      private function onClickClosePanel(param1:MouseEvent) : void
      {
         if(DisplayObject(param1.target).name == "btn_Close")
         {
            ModalDialogManager.getInstance().removeModalDialog(this.introductionPanel);
            this.introductionPanel.removeEventListener(MouseEvent.CLICK,this.onClickClosePanel);
            this.replaceMouseAndStartDrag(this.MC_pen);
         }
      }
      
      public function show() : void
      {
         ModalDialogManager.getInstance().addModalDialog(this,AlignType.NONE,PanelEffect.NONE,true,0,0);
         this.showIntroductionPanel();
      }
      
      internal function frame1() : *
      {
         stop();
      }
      
      private function setClothesColor(param1:MovieClip) : void
      {
         switch(this.currentColor)
         {
            case ColorType.NONE_COLOR:
               param1.gotoAndStop(1);
               break;
            case ColorType.BLUE_COLOR:
               param1.gotoAndStop(2);
               break;
            case ColorType.GREEN_COLOR:
               param1.gotoAndStop(3);
               break;
            case ColorType.RED_COLOR:
               param1.gotoAndStop(4);
         }
      }
   }
}

