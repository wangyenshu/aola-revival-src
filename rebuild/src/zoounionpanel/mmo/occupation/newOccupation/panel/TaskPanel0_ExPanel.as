package mmo.occupation.newOccupation.panel
{
   import flash.display.MovieClip;
   import mmo.common.dialog.NewDialog;
   import flash.display.SimpleButton;
   import flash.events.MouseEvent;
   import flash.text.TextField;
   import mmo.common.AlignType;
   import mmo.common.ProgressFullSprite;
   import mmo.common.bonus.ShowBonusHelper;
   import mmo.common.utils.panel.modaldialog.ModalDialogManager;
   import mmo.framework.comm.SocketClient;
   import mmo.framework.comm.SocketClientEvent;
   import mmo.interfaces.IShowPanel;
   import mmo.interfaces.material.MaterialTypes;
   
   public class TaskPanel0_ExPanel extends MovieClip implements IShowPanel
   {
      
      public var btnclose:SimpleButton;
      
      public var txtget:TextField;
      
      public var txthas:TextField;
      
      public var txthas1:TextField;
      
      private const Cmd:String = "ZooUpdate_1";
      
      private const Ex:String = "HolidayExtension";
      
      private var _n:int;
      
      public function TaskPanel0_ExPanel(param1:int)
      {
         super();
         this.txthas.text = this.txthas1.text = param1.toString();
         this.txtget.text = (param1 * 50).toString();
         this._n = param1;
         this.addEventListener(MouseEvent.CLICK,this.onClick);
      }
      
      private function onClick(param1:MouseEvent) : void
      {
         if(param1.target.name == "btnclose")
         {
            ModalDialogManager.getInstance().removeModalDialog(this);
            // REBUILT: the 2013 bonus panels know no 晶豆 (the later MaterialTypes.JING_DOU): a notice, as the
            // revival's 晶豆 elsewhere (starcoin Beans.got).
            NewDialog.showSucceedMessage("获得了" + this._n * 50 + "晶豆！");
         }
      }
      
      public function showPanel() : void
      {
         ProgressFullSprite.show();
         SocketClient.instance.addEventListener(this.Cmd,this.onGetInfo);
         SocketClient.instance.sendXtMessage(this.Ex,this.Cmd,{});
      }
      
      private function onGetInfo(param1:SocketClientEvent) : void
      {
         ProgressFullSprite.close();
         SocketClient.instance.removeEventListener(this.Cmd,this.onGetInfo);
         ModalDialogManager.getInstance().addModalDialogWithChangLayer(this,AlignType.NONE);
      }
   }
}

