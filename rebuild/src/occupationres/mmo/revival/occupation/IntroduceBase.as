package mmo.revival.occupation
{
   import flash.display.MovieClip;
   import flash.display.Sprite;
   import flash.filters.GlowFilter;
   import flash.text.TextField;
   import flash.text.TextFieldAutoSize;
   import mmo.common.utils.panel.modaldialog.ModalDialogManager;
   import mmo.framework.comm.SocketClient;
   import mmo.framework.comm.SocketClientEvent;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.material.IMaterialGetPanel;
   import mmo.interfaces.occupation.IOccupationService;
   import mmo.revival.RLog;
   import mmo.revival.RUI;

   /**
    * RECONSTRUCTED: the 宇宙职业联盟's introduce panels (occupation/introducepanel0–3, lost). The
    * occupation service shows one to a player not yet of that 协会 (showOccupationTaskPanel, and the
    * 职业协会 main panel's mcType buttons). Their words are the main panel's own, the 协会's
    * description (occupation_service_mainpanel); the look is the rebuilt panels' (RUI).
    *
    * The 亚比协会's joins it (入职: TrainingExtension cm1024_2, the era YabiOccupationClient.
    * becomeMember, whose answer the service itself takes), with what the 晋升奖励 panel of
    * occupation/taskpanel3 says comes of it ("训练师护额 入职成为训练师学徒获得。"), and then shows the
    * 协会's panel. The other three are joined by their quests: theirs only describe.
    */
   public class IntroduceBase extends MovieClip
   {
      protected static const W:int = 420;

      private var type:int;
      private var box:Sprite;
      private var joining:Boolean;

      public function IntroduceBase(type:int, title:String, words:String, join:Boolean)
      {
         super();
         this.type = type;
         var t:TextField = RUI.text(14, 0x1A3A5A, false, W - 60);
         t.autoSize = TextFieldAutoSize.LEFT;
         t.text = words;
         t.x = 30;
         t.y = 60;
         var h:int = int(t.y + t.height) + (join ? 120 : 34);
         box = RUI.panel(W, h, title, close);
         addChild(box);
         box.addChild(t);
         if (join)
         {
            var gift:TextField = RUI.text(14, 0xD9452B, true);
            gift.text = "训练师护额";
            gift.x = 30;
            gift.y = int(t.y + t.height) + 22;
            gift.filters = [new GlowFilter(0xFFFFFF, 1, 3, 3, 4)];
            box.addChild(gift);
            var how:TextField = RUI.text(13, 0x1A3A5A, false);
            how.text = "入职成为训练师学徒获得。";
            how.x = gift.x + gift.width + 8;
            how.y = gift.y + 1;
            box.addChild(how);
            var b:Sprite = RUI.button("入职", onJoin, 110, 32);
            b.x = (W - 110) / 2;
            b.y = h - 54;
            box.addChild(b);
         }
      }

      private function close():void
      {
         SocketClient.instance.removeEventListener("cm1024_2", onJoined);
         ModalDialogManager.getInstance().removeModalDialog(this);
      }

      private function onJoin():void
      {
         if (joining) return;
         joining = true;
         SocketClient.instance.addEventListener("cm1024_2", onJoined);
         SocketClient.instance.sendXtMessage("TrainingExtension", "cm1024_2", {});
      }

      private function onJoined(e:SocketClientEvent):void
      {
         joining = false;
         close();
         if (!e.params.res) return;
         var bn:Array = e.params.bn as Array;
         var next:Function = function():void
         {
            try
            {
               var svc:IOccupationService = ServiceContainer.getService(IOccupationService) as IOccupationService;
               if (svc != null) svc.showOccupationTaskPanel(type);
            }
            catch (err:Error) { RLog.error("introducepanel " + type, err); }
         };
         var getPanel:IMaterialGetPanel = ServiceContainer.getService(IMaterialGetPanel) as IMaterialGetPanel;
         if (bn != null && bn.length > 0 && getPanel != null) getPanel.showPanel(bn[0].type, bn[0].id, bn[0].num, next);
         else next();
      }
   }
}
