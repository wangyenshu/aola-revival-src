package mmo.childsday
{
   import flash.display.InteractiveObject;
   import flash.display.MovieClip;
   import flash.display.SimpleButton;
   import flash.events.MouseEvent;
   import mmo.common.utils.panel.modaldialog.ModalDialogManager;
   import mmo.framework.comm.SocketClient;
   import mmo.houseinterfaces.IHouseService;
   import mmo.interfaces.IService;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.ServiceNames;
   import mmo.play.scene.SceneManager;
   
   public class ChildPanel extends MovieClip
   {
      
      public var mc0:MovieClip;
      
      public var mc1:MovieClip;
      
      internal var curSelect:int = 0;
      
      public var mc3:MovieClip;
      
      public var mc4:MovieClip;
      
      internal var destArr:Array = ["hubblebubblestreet1","hubblebubblestreet1","hubblebubblestreet2","","hubblebubblestreet1"];
      
      public var mc2:MovieClip;
      
      public var btnGo:MovieClip;
      
      internal var mcArr:Array = [];
      
      public var movie:MovieClip;
      
      public var btnClose:SimpleButton;
      
      public function ChildPanel()
      {
         super();
         InteractiveObject(this.btnClose).addEventListener(MouseEvent.CLICK,this.onClose);
         MovieClip(this.btnGo).addEventListener(MouseEvent.CLICK,this.onClickGo);
         var _loc1_:* = 0;
         while(_loc1_ < 5)
         {
            this.mcArr.push(this.getChildByName("mc" + _loc1_) as MovieClip);
            MovieClip(this.mcArr[_loc1_]).addEventListener(MouseEvent.CLICK,this.onClickMc);
            MovieClip(this.mcArr[_loc1_]).buttonMode = true;
            _loc1_++;
         }
         this.setMovie();
      }
      
      private function onClose(param1:MouseEvent = null) : void
      {
         ModalDialogManager.getInstance().removeModalDialog(this);
      }
      
      private function onClickMc(param1:MouseEvent) : void
      {
         var _loc2_:int = int(String(param1.currentTarget.name).charAt(2));
         if(_loc2_ == this.curSelect)
         {
            return;
         }
         this.curSelect = _loc2_;
         this.setMovie();
      }
      
      private function setMovie() : void
      {
         var _loc1_:* = 0;
         while(_loc1_ < 5)
         {
            if(_loc1_ == this.curSelect)
            {
               MovieClip(this.movie).gotoAndStop(_loc1_ + 1);
               MovieClip(this.mcArr[_loc1_]).gotoAndStop(2);
            }
            else
            {
               MovieClip(this.mcArr[_loc1_]).gotoAndStop(1);
            }
            _loc1_++;
         }
         MovieClip(this.btnGo).gotoAndStop(this.curSelect == 3 ? 2 : 1);
      }
      
      private function onClickGo(param1:MouseEvent) : void
      {
         var onGetService:Function = null;
         var evt:MouseEvent = param1;
         if(this.curSelect == 3)
         {
            onGetService = function(param1:IService, param2:Object):void
            {
               IHouseService(param1).houseLoader.loadHouse(SocketClient.instance.myUserName);
            };
            ServiceContainer.instance.tryGetService(ServiceNames.HouseService,onGetService,this);
         }
         else
         {
            SceneManager.getInstance().loadScene(this.destArr[this.curSelect]);
         }
         this.onClose();
      }
   }
}

