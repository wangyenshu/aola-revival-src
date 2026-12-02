package mmo.task41
{
   import flash.display.DisplayObject;
   import flash.display.DisplayObjectContainer;
   import flash.display.Sprite;
   import flash.events.MouseEvent;
   import flash.system.ApplicationDomain;
   import flash.utils.getDefinitionByName;
   import mmo.loader.scheduler.ResScheduler;
   import mmo.framework.comm.SocketClient;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.material.IMaterialGetPanel;
   import mmo.interfaces.material.MaterialTypes;
   import mmo.interfaces.material.item.IItemService;
   import mmo.interfaces.material.item.UserItem;
   import mmo.play.scene.SceneManager;
   import mmo.revival.task.TaskScript;

   /**
    * REBUILT taskext/task41: 布拉德的求知欲 (2011). No script of it survives (only its panels tp41-43). The three rooms
    * of 2013 still hold its plants, item8, item9 and item10 (冰封植物1-3, the plant in its ice), where 4399's
    * walkthrough video shows them picked, in 艾夕冰原 (aixiscene1, the 冰雕广场 of 2013), 冰河瀑布 (aixiscene2) and
    * 寒冰矿场 (aixiscene3); nothing wires them any more. While step 42 is being done, the one not had yet is picked
    * with a click: it goes, and is handed out as its 道具 (GatherClient.collectItem, 14_8) with the 获得 panel, as in
    * the video; once the three are had (step 42, a 14 step on them) HELLO says so, in the video's words. A room
    * without its plant gets its 道具 picture (item/view8-10) there instead. RECONSTRUCTED.
    */
   public class Task41Initialler extends TaskScript
   {
      /** room: [道具, x, y] (the middle of the foot of the room's own plant). */
      private static const PLANTS:Object = {aixiscene1: [8, 196, 372], aixiscene2: [9, 430, 239], aixiscene3: [10, 594, 287]};
      private var plant:Sprite;

      public function Task41Initialler()
      {
         super(41);
      }

      override public function dispose():void
      {
         if (plant != null && plant.parent != null) plant.parent.removeChild(plant);
         plant = null;
         super.dispose();
      }

      override protected function refresh():void
      {
         if (step == 43 && stepChanged)
         {
            say(1, <config><context npcId="1" str="主人，冰封植物已经收集齐全了，现在可以回去找布拉德了。"><choice str="布拉德肯定会很开心。"/></context></config>);
            return;
         }
         var p:Array = PLANTS[scene] as Array;
         if (step != 42 || p == null || plant != null || has(int(p[0]))) return;
         var info:Object = SceneManager.getInstance().loadedSceneInfo;
         var layer:DisplayObjectContainer = info && info.scene ? info.scene.container as DisplayObjectContainer : null;
         if (layer == null) return;
         var id:int = int(p[0]);
         plant = new Sprite();
         plant.name = "frozenPlant";
         plant.x = p[1];
         plant.y = p[2];
         var own:DisplayObject = layer.getChildByName("item" + id);
         if (own == null) picture(id);
         plant.graphics.beginFill(0, 0);
         plant.graphics.drawRect(-33, -76, 66, 78);
         plant.graphics.endFill();
         plant.buttonMode = true;
         layer.addChild(plant);
         plant.addEventListener(MouseEvent.CLICK, function(e:MouseEvent):void
         {
            e.stopPropagation();
            if (own != null) own.visible = false;
            if (plant != null && plant.parent != null) plant.parent.removeChild(plant);
            SocketClient.instance.sendXtMessage("MaterialExtension", "14_8", {ii: id, qt: 1});
            var get:IMaterialGetPanel = ServiceContainer.getService(IMaterialGetPanel) as IMaterialGetPanel;
            if (get != null) get.showPanel(MaterialTypes.ITEM, id, 1);
         });
      }

      /** The 道具's picture in the plant's place (a room that has lost its own). */
      private function picture(id:int):void
      {
         var cls:String = "mmo.item.view" + id;
         var into:Sprite = plant;
         var put:Function = function(... a):void
         {
            if (!ApplicationDomain.currentDomain.hasDefinition(cls)) return;
            var v:DisplayObject = new (getDefinitionByName(cls) as Class)() as DisplayObject;
            v.x = -22;
            v.y = -55;
            into.addChildAt(v, 0);
         };
         if (ApplicationDomain.currentDomain.hasDefinition(cls)) put();
         else ResScheduler.getResource("item/view" + id, put, cls, function(e:* = null):void {});
      }

      private function has(id:int):Boolean
      {
         var items:IItemService = ServiceContainer.getService(IItemService) as IItemService;
         var u:UserItem = items ? items.getMyItemById(id) : null;
         return u != null && u.quantity > 0;
      }
   }
}
