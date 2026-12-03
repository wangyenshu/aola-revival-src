package mmo.occupation.newOccupation.panel.zoo
{
   public class TypeIdsHelper
   {
      
      private var ids:Array = [];
      
      public var currentPage:int;
      
      public var totalPage:int;
      
      public var totalNum:int;
      
      private var eachPageCount:int;
      
      public function TypeIdsHelper(param1:Array, param2:int)
      {
         super();
         this.ids = param1;
         this.eachPageCount = param2;
         this.resetCurrentPage();
      }
      
      public function getCurretnPageIds() : Array
      {
         if(this.totalNum == 0)
         {
            return null;
         }
         var _loc1_:Array = [];
         var _loc2_:int = (this.currentPage - 1) * this.eachPageCount;
         var _loc3_:int = 0;
         while(_loc2_ + _loc3_ < this.ids.length && _loc3_ < this.eachPageCount)
         {
            _loc1_.push(this.ids[_loc2_ + _loc3_]);
            _loc3_++;
         }
         return _loc1_;
      }
      
      public function resetCurrentPage() : void
      {
         if(this.ids == null || this.ids.length == 0)
         {
            this.totalPage = 0;
            this.totalNum = 0;
            this.currentPage = 0;
         }
         else
         {
            this.totalPage = (this.ids.length + this.eachPageCount - 1) / this.eachPageCount;
            this.currentPage = 1;
            this.totalNum = this.ids.length;
         }
      }
      
      public function next() : void
      {
         if(this.currentPage == 0)
         {
            return;
         }
         ++this.currentPage;
         if(this.currentPage > this.totalPage)
         {
            this.currentPage = this.totalPage;
         }
      }
      
      public function back() : void
      {
         if(this.currentPage == 0)
         {
            return;
         }
         --this.currentPage;
         if(this.currentPage < 1)
         {
            this.currentPage = 1;
         }
      }
   }
}

